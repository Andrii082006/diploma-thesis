import hashlib
import json
import re
from datetime import datetime, timedelta, timezone, time

from bson import ObjectId
from pymongo import ReturnDocument
from app.repositories.banking import get_transactions_collection
from app.schemas.intelligent_assistant import AssistantToolResult
from app.schemas.financial_controls import AlertItem, AlertReport, AlertAction, CategoryUpdate, CorrectionRow, CorrectionList
from app.services.assistant_preferences import owned_pln_account, read_preferences, money
from app.services.savings_goals import read_savings_goals
from app.services.budgets import get_account_budgets
from app.services.forecasting import (get_account_forecast, ForecastDataChangedError, ForecastInvalidHistoryError)
from app.services.ai_client import AIServiceResponseError, AIServiceUnavailableError

DISCLAIMER = ('Alerts are calculated on demand from recorded synthetic data, not monitored in the background. '
              'Forecasts are estimates; anomaly flags do not establish fraud. Checks may be unavailable. '
              'Account data may change between checks.')

class ControlsConflictError(RuntimeError):
    pass
class CorrectionNotFoundError(RuntimeError):
    pass
class CorrectionInputError(RuntimeError):
    pass


def make_alert(id, severity, title, message, source, evidence):
    payload = json.dumps([id, severity, title, message, source, evidence], sort_keys=True, ensure_ascii=False)
    return AlertItem(id=id, fingerprint=hashlib.sha256(payload.encode()).hexdigest(), severity=severity,
                     title=title, message=message, source=source)


def acknowledge_key(user_id, account_id, alert_id):
    return f'{user_id}:{account_id}:{alert_id}'


def alert_collection():
    return get_transactions_collection().database['assistant_alert_acknowledgements']


async def read_alerts(*, user_id, account_id):
    account = await owned_pln_account(user_id, account_id)
    aid = account['_id']
    alerts = []
    checks = {}
    def add(id, severity, title, message, source, evidence):
        alerts.append(make_alert(id, severity, title, message, source, evidence))

    prefs = (await read_preferences(user_id=user_id, account_id=account_id)).preferences
    reserve = prefs.reserve_minor
    balance = account['balance_minor']
    checks['current_reserve'] = 'checked' if reserve is not None else 'not_configured'
    if reserve is not None and balance < reserve:
        add('current-reserve', 'high', 'Cash reserve below target',
            f'Current recorded balance {money(balance)} is below your reserve {money(reserve)} by {money(reserve-balance)}.',
            'account_preferences', [balance, reserve])

    budgets = await get_account_budgets(user_id=user_id, account_id=account_id)
    checks['budgets'] = 'checked'
    for item in budgets.budgets:
        if item.status in ('near_limit', 'limit_reached', 'over_limit'):
            add('budget-'+item.category.lower(), 'medium' if item.status == 'near_limit' else 'high',
                f'{item.category} budget: {item.status.replace("_", " ")}',
                f'Recorded spending {money(item.spent_minor)}; configured limit {money(item.limit_minor)} over the last 28 complete UTC days.',
                'personal_budgets', [item.spent_minor, item.limit_minor, item.status])

    goals = await read_savings_goals(user_id=user_id, account_id=account_id)
    checks['savings_goals'] = goals.combined_status
    if goals.combined_status in ('above_recent_pace', 'deadline_reached'):
        msg = ('Combined required savings rate exceeds recent recorded net cashflow.' if goals.combined_status == 'above_recent_pace'
               else 'At least one outstanding savings goal has reached its deadline.')
        add('savings-goals', 'medium', 'Savings goals need review', msg, 'savings_goals',
            [goals.revision, goals.combined_status, goals.combined_required_30_day_minor, goals.estimated_30_day_cashflow_minor])

    now = datetime.now(timezone.utc)
    end = datetime.combine(now.date(), time.min, tzinfo=timezone.utc)
    collection = get_transactions_collection()
    count = await collection.count_documents({'user_id':user_id, 'account_id':aid, 'currency':'PLN', 'status':'completed',
        'booked_at':{'$gte':end-timedelta(days=28),'$lt':end}, 'risk_level':'elevated',
        'anomaly_model_version':{'$regex':'^anomaly-'}, 'anomaly_source':{'$ne':'synthetic-seed'}}, maxTimeMS=5000)
    checks['anomalies'] = 'checked'
    if count:
        add('anomalies','high','Stored unusual transaction signals',
            f'{count} completed transaction(s) in the last 28 complete UTC days have a stored elevated risk flag. These flags do not establish fraud.',
            'anomaly_detection',[count, end.date().isoformat()])

    try:
        forecast = await get_account_forecast(user_id=user_id, account_id=account_id, horizon_days=30)
        checks['forecast'] = forecast.status
        if forecast.status == 'ok' and forecast.points:
            low = min(forecast.points, key=lambda p:p.predicted_balance_minor)
            if low.predicted_balance_minor < 0:
                add('negative-forecast','high','Estimated negative daily balance',
                    f'Lowest estimated daily closing balance: {money(low.predicted_balance_minor)} on {low.date}. Forecasts are not guaranteed.',
                    'financial_forecast',[low.predicted_balance_minor,str(low.date)])
            if reserve is not None and low.predicted_balance_minor < reserve:
                add('forecast-reserve','medium','Estimated reserve shortfall',
                    f'Lowest estimated daily closing balance {money(low.predicted_balance_minor)} on {low.date} is below your reserve {money(reserve)}.',
                    'financial_forecast',[low.predicted_balance_minor,str(low.date),reserve])
    except (ForecastDataChangedError, ForecastInvalidHistoryError, AIServiceResponseError, AIServiceUnavailableError):
        checks['forecast'] = 'unavailable'

    if alerts:
        keys = [acknowledge_key(user_id, aid, a.id) for a in alerts]
        cursor = alert_collection().find({'_id':{'$in':keys},'user_id':user_id,'account_id':aid})
        stored = {d['_id']:d async for d in cursor}
        for a in alerts:
            state = stored.get(acknowledge_key(user_id,aid,a.id),{})
            a.acknowledged = state.get('fingerprint') == a.fingerprint and state.get('acknowledged') is True
    alerts.sort(key=lambda a:(a.acknowledged,a.severity!='high',a.id))
    return AlertReport(account_id=str(aid), generated_at=now.isoformat(), alerts=alerts, checks=checks, disclaimer=DISCLAIMER)


async def set_alert_acknowledgement(*, user_id, account_id, action: AlertAction):
    report = await read_alerts(user_id=user_id, account_id=account_id)
    item = next((a for a in report.alerts if a.id==action.alert_id and a.fingerprint==action.fingerprint),None)
    if item is None:
        raise ControlsConflictError('Alert changed. Refresh the alert list before trying again.')
    aid = ObjectId(report.account_id)
    await alert_collection().update_one({'_id':acknowledge_key(user_id,aid,item.id),'user_id':user_id,'account_id':aid},
        {'$set':{'fingerprint':item.fingerprint,'acknowledged':action.acknowledged,'updated_at':datetime.now(timezone.utc)}},upsert=True)
    item.acknowledged = action.acknowledged
    return item


def explicit_alert_query(message):
    return bool(re.fullmatch(r'(?:please )?(?:show|list|check|review) (?:me )?(?:my |the )?(?:financial )?alerts[.!?]?', ' '.join(message.casefold().split())))


async def execute_financial_alerts(*, user_id, account_id):
    report = await read_alerts(user_id=user_id, account_id=account_id)
    lines = [f'Current alert report: {len(report.alerts)} active alert(s), {sum(not a.acknowledged for a in report.alerts)} unacknowledged.']
    lines.extend(f'{a.title}: {a.message}' for a in report.alerts)
    lines.append('Check status: '+ '; '.join(f'{k}: {v}' for k,v in report.checks.items())+'.')
    lines.append(DISCLAIMER)
    return AssistantToolResult(name='financial_alerts', status='completed', title='Financial alerts', summary=' '.join(lines),data=report.model_dump(mode='json'))


def transaction_filter(user_id, account_id):
    return {'user_id':user_id,'account_id':account_id,'currency':'PLN','status':'completed'}


def correction_row(doc):
    booked = doc['booked_at']
    if booked.tzinfo is None: booked = booked.replace(tzinfo=timezone.utc)
    return CorrectionRow(id=str(doc['_id']), merchant=str(doc.get('merchant') or 'Unknown merchant'), booked_at=booked.isoformat(),
        amount_minor=doc['amount_minor'],category=doc['category'],original_category=doc.get('manual_original_category',doc['category']),
        correction_revision=doc.get('category_correction_revision',0),risk_level=doc.get('risk_level','unknown'))


async def read_corrections(*, user_id, account_id):
    account=await owned_pln_account(user_id,account_id)
    cursor=get_transactions_collection().find(transaction_filter(user_id,account['_id'])).sort([('booked_at',-1),('_id',-1)]).limit(30)
    return CorrectionList(account_id=str(account['_id']),transactions=[correction_row(d) async for d in cursor])


def validate_category_direction(category, amount):
    if category == 'Income' and amount <= 0:
        raise CorrectionInputError('Income requires an incoming transaction.')
    if category in ('Food','Transport','Shopping','Subscriptions') and amount >= 0:
        raise CorrectionInputError('This category requires an outgoing transaction.')


async def correct_category(*, user_id, account_id, transaction_id, update: CategoryUpdate):
    account=await owned_pln_account(user_id,account_id)
    if not ObjectId.is_valid(transaction_id): raise CorrectionNotFoundError('Transaction not found.')
    query={**transaction_filter(user_id,account['_id']),'_id':ObjectId(transaction_id)}
    collection=get_transactions_collection()
    doc=await collection.find_one(query)
    if doc is None: raise CorrectionNotFoundError('Transaction not found.')
    revision=doc.get('category_correction_revision',0)
    if revision != update.expected_revision: raise ControlsConflictError('Transaction changed. Refresh before editing.')
    if doc['category']==update.category: return correction_row(doc)
    if revision >= 50: raise ControlsConflictError('Category correction limit reached.')
    validate_category_direction(update.category,doc['amount_minor'])
    now=datetime.now(timezone.utc)
    version_filter={'category_correction_revision':revision} if 'category_correction_revision' in doc else {'category_correction_revision':{'$exists':False}}
    note='Manual category correction: the stored classification confidence, model version and anomaly signal refer to the original automated analysis, not the corrected category.'
    explanations=[x for x in doc.get('explanation',[]) if isinstance(x,str) and not x.startswith('Manual category correction:')]
    updated=await collection.find_one_and_update({**query,**version_filter,'category':doc['category']},
        {'$set':{'category':update.category,'manual_original_category':doc.get('manual_original_category',doc['category']),
                 'category_correction_revision':revision+1,'category_corrected_at':now,'explanation':[note,*explanations]},
         '$push':{'category_correction_history':{'from':doc['category'],'to':update.category,'user_id':user_id,'created_at':now}}},
        return_document=ReturnDocument.AFTER)
    if updated is None: raise ControlsConflictError('Transaction changed. Refresh before editing.')
    return correction_row(updated)

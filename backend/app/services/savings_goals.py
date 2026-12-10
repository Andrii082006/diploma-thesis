from datetime import date, datetime, time, timedelta, timezone
from bson import ObjectId
from pymongo.errors import DuplicateKeyError

from app.repositories.banking import get_transactions_collection
from app.schemas.intelligent_assistant import AssistantToolResult
from app.schemas.savings_goals import SavingsGoal, SavingsGoalUpdate, SavingsGoalAnalysis, SavingsGoalsResponse
from app.services.assistant_preferences import owned_pln_account, money

DISCLAIMER = ('Amounts saved are manually declared and are not reserved funds. '
              'The comparison uses recorded net cashflow over the last 28 complete UTC days, '
              'including transfers, scaled to 30 days. It is not a forecast or a guarantee of affordability. '
              'History may be incomplete. No payments or account changes are performed.')


class SavingsGoalsConflictError(RuntimeError):
    pass


def goal_collection():
    return get_transactions_collection().database['savings_goals']


def goal_filter(user_id, account_id):
    return {'_id': f'{user_id}:{account_id}', 'user_id': user_id, 'account_id': account_id}


def analyze_goals(goals, today, net):
    # Floor signed historical rate; ceil the required rate to whole minor units.
    pace = net * 30 // 28 if net is not None else None
    items = []
    for goal in goals:
        remaining = max(0, goal.target_minor - goal.saved_minor)
        days = max(0, (date.fromisoformat(goal.deadline) - today).days)
        required = 0 if remaining == 0 else ((remaining * 30 + days - 1) // days if days else None)
        if remaining == 0:
            status = 'achieved'
        elif days == 0:
            status = 'deadline_reached'
        elif pace is None:
            status = 'insufficient_history'
        else:
            status = 'within_recent_pace' if required <= pace else 'above_recent_pace'
        items.append(SavingsGoalAnalysis(**goal.model_dump(), remaining_minor=remaining,
            days_remaining=days, progress_percentage=round(min(goal.saved_minor, goal.target_minor) * 100 / goal.target_minor, 2),
            required_30_day_minor=required, status=status))
    open_items = [g for g in items if g.remaining_minor > 0]
    if not open_items:
        combined, combined_status = 0, 'no_open_goals'
    elif any(g.required_30_day_minor is None for g in open_items):
        combined, combined_status = None, 'deadline_reached'
    else:
        combined = sum(g.required_30_day_minor for g in open_items)
        combined_status = ('insufficient_history' if pace is None else
                           'within_recent_pace' if combined <= pace else 'above_recent_pace')
    return items, pace, combined, combined_status


async def recent_cashflow(user_id, account_id, today):
    start = datetime.combine(today - timedelta(days=28), time.min, tzinfo=timezone.utc)
    end = datetime.combine(today, time.min, tzinfo=timezone.utc)
    base = {'user_id': user_id, 'account_id': account_id, 'currency': 'PLN', 'status': 'completed'}
    collection = get_transactions_collection()
    # At least one recorded transaction on or before the window start is required.
    prior = await collection.find_one({**base, 'booked_at': {'$lte': start}}, projection={'_id': 1})
    if prior is None:
        return None
    cursor = await collection.aggregate([
        {'$match': {**base, 'booked_at': {'$gte': start, '$lt': end}}},
        {'$group': {'_id': None, 'net': {'$sum': '$amount_minor'}}},
    ], maxTimeMS=5000)
    result = await cursor.to_list(length=1)
    return int(result[0]['net']) if result else 0


async def make_report(user_id, account_id, revision, goals):
    today = datetime.now(timezone.utc).date()
    net = await recent_cashflow(user_id, account_id, today) if goals else None
    items, pace, combined, status = analyze_goals(goals, today, net)
    return SavingsGoalsResponse(account_id=str(account_id), revision=revision, as_of=today.isoformat(),
        history_start=(today - timedelta(days=28)).isoformat(), history_end_exclusive=today.isoformat(),
        history_available=net is not None, recent_net_cashflow_minor=net, estimated_30_day_cashflow_minor=pace,
        combined_required_30_day_minor=combined, combined_status=status, goals=items, disclaimer=DISCLAIMER)


async def read_savings_goals(*, user_id: ObjectId, account_id: str):
    account = await owned_pln_account(user_id, account_id)
    aid = account['_id']
    document = await goal_collection().find_one(goal_filter(user_id, aid))
    stored = SavingsGoalUpdate.model_validate({'revision': document['revision'], 'goals': document['goals']}) if document else SavingsGoalUpdate(revision=0, goals=[])
    return await make_report(user_id, aid, stored.revision, stored.goals)


async def save_savings_goals(*, user_id: ObjectId, account_id: str, update: SavingsGoalUpdate):
    account = await owned_pln_account(user_id, account_id)
    aid = account['_id']
    query = goal_filter(user_id, aid)
    collection = goal_collection()
    now = datetime.now(timezone.utc)
    if update.revision >= 2_147_483_647:
        raise SavingsGoalsConflictError("Revision limit reached.")
    new_revision = update.revision + 1
    report = await make_report(user_id, aid, new_revision, update.goals)
    values = {'revision': new_revision, 'goals': [goal.model_dump() for goal in update.goals], 'updated_at': now}
    if update.revision == 0:
        try:
            await collection.insert_one({**query, **values, 'created_at': now})
        except DuplicateKeyError as error:
            raise SavingsGoalsConflictError('Goals changed. Reload before saving.') from error
    else:
        result = await collection.update_one({**query, 'revision': update.revision}, {'$set': values})
        if result.modified_count != 1:
            raise SavingsGoalsConflictError('Goals changed. Reload before saving.')
    return report


def explicit_goal_query(message):
    import re
    # Narrow read-only routing for the UI's canonical question and common variants.
    return bool(re.fullmatch(r'(?:please )?(?:show|list|analyze|analyse|review|check) (?:me )?(?:my |the )?savings goals[.!?]?', ' '.join(message.casefold().split())))


async def execute_savings_goals(*, user_id: ObjectId, account_id: str):
    report = await read_savings_goals(user_id=user_id, account_id=account_id)
    if not report.goals:
        summary = 'No savings goals are configured. Open Savings Goals to set a target, a manually saved amount and a deadline.'
    else:
        labels = {'achieved': 'declared target reached', 'deadline_reached': 'deadline reached with an outstanding amount',
                  'insufficient_history': 'insufficient recorded history', 'within_recent_pace': 'required rate is within recent recorded cashflow pace',
                  'above_recent_pace': 'required rate exceeds recent recorded cashflow pace'}
        lines = [f'Savings goals as of {report.as_of} UTC. Configured goals: {len(report.goals)}.']
        for goal in report.goals:
            required = money(goal.required_30_day_minor) if goal.required_30_day_minor is not None else 'not applicable'
            lines.append(f'{goal.name}: target {money(goal.target_minor)}, manually declared saved {money(goal.saved_minor)}, remaining {money(goal.remaining_minor)}, deadline {goal.deadline}, required per 30 days {required}; {labels[goal.status]}.')
        if report.estimated_30_day_cashflow_minor is not None:
            lines.append(f'Recent net cashflow scaled to 30 days: {money(report.estimated_30_day_cashflow_minor)}.')
        if report.combined_required_30_day_minor is not None:
            lines.append(f'Combined required 30-day rate: {money(report.combined_required_30_day_minor)}.')
        lines.append('Combined comparison: ' + report.combined_status.replace('_', ' ') + '.')
        summary = ' '.join(lines)
    return AssistantToolResult(name='savings_goals', status='completed', title='Savings goals analysis', summary=summary + ' ' + DISCLAIMER, data=report.model_dump(mode='json'))

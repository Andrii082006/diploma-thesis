# Pełna dokumentacja projektu AI Banking — MongoDB
> Wersja dokumentacji: 2026-07-23  
> Główna baza danych: MongoDB  
> Dokument wygenerowany z rozdziałów w katalogu `docs/`.
## Informacje o repozytorium
# Dokumentacja projektu dyplomowego — AI Banking

Repozytorium zawiera kompletną dokumentację projektową pracy dyplomowej dotyczącej zaprojektowania i implementacji aplikacji bankowej wykorzystującej MongoDB i sztuczną inteligencję do personalizacji danych i usług finansowych użytkownika.

Dokumentacja została przygotowana w formacie Markdown i może być:

- przechowywana bezpośrednio w repozytorium Git,
- publikowana jako strona dokumentacyjna za pomocą MkDocs,
- eksportowana do PDF lub DOCX po zakończeniu projektu,
- rozwijana równolegle z kodem aplikacji.

## Uruchomienie dokumentacji lokalnie

```bash
python -m venv .venv
source .venv/bin/activate        # Linux/macOS
# .venv\Scripts\activate       # Windows PowerShell

pip install -r requirements-docs.txt
mkdocs serve
```

Dokumentacja będzie dostępna pod adresem:

```text
http://127.0.0.1:8000
```

## Budowa wersji statycznej

```bash
mkdocs build --strict
```

Wygenerowana strona znajdzie się w katalogu `site/`.

## Najważniejsze części dokumentacji

- koncepcja i cele pracy,
- analiza problemu i dziedziny,
- wymagania funkcjonalne i niefunkcjonalne,
- przypadki użycia,
- architektura systemu,
- dokumentowy model danych MongoDB,
- specyfikacja API,
- projekt modułów AI,
- bezpieczeństwo i ochrona prywatności,
- testy i metodyka ewaluacji,
- wdrożenie i utrzymanie MongoDB replica set,
- harmonogram i zarządzanie ryzykiem,
- instrukcja użytkownika i administratora,
- macierz śledzenia wymagań.

## Ważna uwaga

Dokumentacja nie zawiera zmyślonych wyników eksperymentów. Rozdziały dotyczące oceny modeli definiują metodykę, metryki, kryteria akceptacji oraz sposób raportowania. Wartości liczbowe należy uzupełnić dopiero po wykonaniu rzeczywistych testów na zaimplementowanym systemie.


## Decyzja bazodanowa

Dokumentacja zakłada MongoDB jako jedyną główną bazę danych aplikacji. Model obejmuje kolekcje, walidatory JSON Schema, indeksy, transakcje wielodokumentowe, idempotencję, Change Streams oraz procedury `mongodump`/`mongorestore`.


## Przykłady MongoDB

Katalog `examples/mongodb` zawiera lokalny Docker Compose, skrypt inicjalizacji replica setu, walidatory JSON Schema i definicje indeksów. Profil jest przeznaczony wyłącznie do danych syntetycznych i lokalnego developmentu.


---

# AI Banking — dokumentacja projektu dyplomowego

## Temat projektu

**Projekt i implementacja aplikacji bankowej wykorzystującej sztuczną inteligencję do personalizacji danych i usług finansowych użytkownika**

## Charakter projektu

Projekt ma charakter projektowo-implementacyjny oraz eksperymentalny. Jego rezultatem ma być prototyp aplikacji internetowej symulującej wybrane funkcje bankowości cyfrowej i wykorzystującej modele uczenia maszynowego do analizy danych transakcyjnych.

System nie obsługuje prawdziwych pieniędzy ani rzeczywistych rachunków bankowych. Wszystkie dane są syntetyczne lub zanonimizowane. Takie ograniczenie pozwala skoncentrować się na zagadnieniach architektury, bezpieczeństwa, analizy danych, personalizacji oraz oceny modeli AI bez naruszania poufności danych finansowych.

## Główne funkcje systemu

System obejmuje:

- rejestrację i uwierzytelnianie użytkowników,
- obsługę testowych rachunków i transakcji,
- automatyczną klasyfikację wydatków,
- wykrywanie nietypowych transakcji,
- analizę budżetu i celów oszczędnościowych,
- prognozowanie przyszłych wydatków i salda,
- generowanie spersonalizowanych rekomendacji,
- inteligentnego asystenta finansowego,
- panel administracyjny i mechanizmy audytu,
- dokumentową bazę MongoDB z transakcjami i wersjonowaniem schematu.

## Założenia dokumentacji

Dokumentacja opisuje stan docelowy prototypu oraz sposób jego realizacji. Każde wymaganie otrzymuje identyfikator i jest powiązane z przypadkiem użycia, komponentem oraz testem. Dzięki temu dokumentacja może być aktualizowana wraz z kodem i pełnić rolę źródła prawdy dla projektu.

## Granice odpowiedzialności systemu

Aplikacja wspiera użytkownika w analizie danych, ale nie podejmuje za niego wiążących decyzji finansowych. Model AI może wskazać nietypową transakcję lub zaproponować ograniczenie wydatków, lecz nie blokuje automatycznie rachunku i nie wykonuje operacji bez potwierdzenia użytkownika.

## Struktura dokumentacji

Dokumentacja została podzielona na pięć części:

1. koncepcja i analiza problemu,
2. analiza wymagań,
3. projekt techniczny oparty na MongoDB,
4. implementacja, testowanie i wdrożenie,
5. instrukcje oraz dodatki.

## Status rezultatów

W dokumentacji rozróżniono:

- **wymagania projektowe** — elementy, które system ma realizować,
- **kryteria akceptacji** — sposób sprawdzenia poprawności,
- **wyniki eksperymentalne** — dane, których nie wolno uzupełniać bez wykonania rzeczywistych testów.

Dzięki temu dokument pozostaje rzetelny i nie przedstawia przewidywań jako wykonanych pomiarów.


---

# 1. Wprowadzenie

## 1.1. Uzasadnienie wyboru tematu

Bankowość elektroniczna stała się podstawowym sposobem kontaktu klienta z instytucją finansową. Tradycyjne aplikacje bankowe koncentrują się głównie na prezentacji salda, historii transakcji oraz realizacji operacji płatniczych. Rosnąca liczba danych i rozwój metod uczenia maszynowego umożliwiają jednak tworzenie systemów, które nie tylko prezentują informacje, lecz także pomagają je interpretować.

Dane transakcyjne zawierają informacje o regularnych opłatach, sposobie wydawania pieniędzy, sezonowości kosztów, zmianach dochodu oraz zdarzeniach odbiegających od zwykłego zachowania użytkownika. Ich analiza może wspierać planowanie budżetu, wykrywanie nadużyć i wcześniejsze reagowanie na ryzyko utraty płynności finansowej.

Wykorzystanie sztucznej inteligencji w tym obszarze wiąże się jednocześnie z istotnymi problemami technicznymi i etycznymi. Modele muszą działać na danych wrażliwych, generowane wyniki powinny być możliwe do wyjaśnienia, a błędna predykcja nie może prowadzić do nieodwracalnej decyzji. Z tego względu projekt stanowi połączenie zagadnień inżynierii oprogramowania, uczenia maszynowego, cyberbezpieczeństwa i projektowania interfejsów użytkownika.

## 1.2. Przedmiot pracy

Przedmiotem pracy jest projekt i prototyp aplikacji bankowej, która analizuje historię transakcji użytkownika oraz wykorzystuje wyniki modeli AI do personalizacji informacji i usług finansowych.

System będzie działał na danych testowych. Aplikacja zasymuluje wybrane funkcje bankowości elektronicznej, lecz nie będzie połączona z rzeczywistą infrastrukturą płatniczą.

## 1.3. Znaczenie inżynierskie

Najważniejsze wyzwania inżynierskie obejmują:

- zaprojektowanie bezpiecznej architektury systemu,
- rozdzielenie logiki bankowej od logiki modeli AI,
- przygotowanie realistycznych danych syntetycznych,
- integrację predykcji z bieżącym przepływem transakcji,
- ograniczenie skutków niedostępności modelu,
- ocenę modeli na danych niezrównoważonych,
- zapewnienie wyjaśnialności alertów i rekomendacji,
- utrzymanie zgodności dokumentacji z implementacją.

## 1.4. Wartość użytkowa

Prototyp ma pokazać, w jaki sposób system bankowy może:

- automatycznie porządkować wydatki,
- wskazywać nietypowe operacje,
- przewidywać saldo na koniec miesiąca,
- ostrzegać przed przekroczeniem budżetu,
- wspierać realizację celów oszczędnościowych,
- odpowiadać na pytania dotyczące sytuacji finansowej użytkownika.

## 1.5. Ograniczenia

System nie będzie produkcyjnym systemem bankowym. W szczególności projekt nie obejmuje:

- rzeczywistych przelewów i płatności,
- integracji z sieciami kartowymi,
- pełnej weryfikacji tożsamości klienta,
- automatycznego udzielania kredytów,
- wiążącego doradztwa inwestycyjnego,
- zapewnienia formalnej zgodności z każdym wymaganiem regulacyjnym dla instytucji finansowej.

Ograniczenia są celowe. Pozwalają utrzymać wykonalny zakres pracy dyplomowej i skoncentrować się na jakości projektu oraz ocenie zastosowanych metod.


---

# 2. Cel, zakres i problem badawczy

## 2.1. Cel główny

Celem głównym pracy jest zaprojektowanie, implementacja i ocena prototypu aplikacji bankowej wykorzystującej metody sztucznej inteligencji do analizy danych transakcyjnych, personalizacji informacji finansowych, wykrywania anomalii oraz prognozowania sytuacji finansowej użytkownika.

## 2.2. Cele szczegółowe

| ID | Cel szczegółowy | Rezultat |
|---|---|---|
| C-01 | Przeprowadzić analizę problemu i istniejących klas rozwiązań | Rozdział analityczny i kryteria projektu |
| C-02 | Opracować wymagania funkcjonalne i niefunkcjonalne | Specyfikacja wymagań |
| C-03 | Zaprojektować architekturę systemu i model danych | Diagramy oraz opis komponentów |
| C-04 | Zaimplementować podstawowe funkcje aplikacji bankowej | Działający prototyp |
| C-05 | Zaimplementować klasyfikację transakcji | Model i punkt końcowy predykcji |
| C-06 | Zaimplementować wykrywanie anomalii | Wynik ryzyka i alerty |
| C-07 | Zaimplementować prognozowanie wydatków i salda | Prognozy z oceną błędu |
| C-08 | Zaimplementować rekomendacje i asystenta | Personalizowane komunikaty |
| C-09 | Przeprowadzić testy techniczne i eksperymenty ML | Raport z wynikami |
| C-10 | Ocenić ograniczenia, ryzyka i możliwość dalszego rozwoju | Wnioski końcowe |

## 2.3. Problem badawczy

Główny problem badawczy brzmi:

> W jakim stopniu zastosowanie metod uczenia maszynowego do analizy danych transakcyjnych może poprawić personalizację informacji finansowych, wspierać zarządzanie budżetem oraz ułatwiać identyfikowanie nietypowych operacji?

## 2.4. Pytania badawcze

- **PB-01:** Jakie cechy transakcji mają największą wartość dla automatycznej klasyfikacji wydatków?
- **PB-02:** Który z porównywanych modeli klasyfikacji zapewnia najlepszy kompromis między jakością a interpretowalnością?
- **PB-03:** Czy metody nienadzorowane pozwalają wykrywać użyteczne anomalie przy ograniczonej liczbie oznaczonych oszustw?
- **PB-04:** Jak liczba fałszywych alertów wpływa na użyteczność modułu bezpieczeństwa?
- **PB-05:** Czy model prognozujący osiąga lepszy wynik niż prosta metoda bazowa?
- **PB-06:** Jak przedstawiać rekomendacje, aby użytkownik rozumiał ich źródło i ograniczenia?
- **PB-07:** Jak zaprojektować integrację z AI, aby awaria modelu nie uniemożliwiała korzystania z podstawowych funkcji aplikacji?

## 2.5. Teza pracy

**Zastosowanie odpowiednio dobranych metod uczenia maszynowego do analizy historii transakcji umożliwia użyteczną personalizację informacji finansowych, automatyczną klasyfikację wydatków, identyfikowanie nietypowych operacji oraz prognozowanie krótkoterminowej sytuacji finansowej użytkownika, pod warunkiem zastosowania bezpiecznej architektury, metod wyjaśniania wyników i kontroli decyzji przez człowieka.**

## 2.6. Zakres funkcjonalny

System obejmuje:

- konta użytkowników i role,
- uwierzytelnianie oraz zarządzanie sesją,
- testowe rachunki i transakcje,
- kategoryzację transakcji,
- analizę anomalii,
- budżety i cele oszczędnościowe,
- prognozy finansowe,
- rekomendacje,
- asystenta finansowego,
- alerty i audyt.

## 2.7. Zakres techniczny

Projekt zakłada aplikację internetową opartą na:

- interfejsie typu Single Page Application,
- backendzie udostępniającym REST API,
- dokumentowej bazie danych MongoDB,
- osobnym komponencie odpowiedzialnym za modele AI,
- konteneryzacji środowiska,
- automatycznych testach uruchamianych w CI.

## 2.8. Rezultaty pracy

Rezultatami mają być:

1. repozytorium kodu,
2. działająca aplikacja demonstracyjna,
3. generator danych syntetycznych,
4. modele bazowe i modele eksperymentalne,
5. raport z testów,
6. dokumentacja techniczna,
7. instrukcja uruchomienia,
8. analiza ograniczeń i wniosków.


---

# 3. Analiza dziedziny

## 3.1. Bankowość cyfrowa

Aplikacja bankowa jest systemem o podwyższonych wymaganiach w zakresie bezpieczeństwa, integralności danych i dostępności. Nawet w prototypie należy stosować wzorce projektowe właściwe dla systemów finansowych: kontrolę dostępu, rejestrowanie operacji, jednoznaczne identyfikatory transakcji, walidację danych i ochronę przed wielokrotnym wykonaniem tej samej operacji.

W projekcie funkcje bankowe pełnią rolę środowiska dla analizy danych. Priorytetem nie jest odwzorowanie całego systemu bankowego, lecz stworzenie wiarygodnego kontekstu, w którym można ocenić działanie modułów AI.

## 3.2. Personalizacja usług finansowych

Personalizacja oznacza dopasowanie sposobu prezentacji danych i generowanych usług do sytuacji konkretnego użytkownika. W projekcie personalizacja może obejmować:

- priorytetyzację alertów,
- indywidualne limity budżetowe,
- rekomendacje oparte na historii wydatków,
- prognozy wykorzystujące cykliczne przychody i koszty,
- dostosowanie treści asystenta do danych użytkownika.

Personalizacja nie powinna opierać się na nadmiernym profilowaniu. System ma korzystać z minimalnego zakresu danych niezbędnego do wygenerowania danej funkcji.

## 3.3. Klasyfikacja transakcji

Klasyfikacja polega na przypisaniu transakcji do kategorii, na przykład „żywność”, „transport”, „mieszkanie” lub „rozrywka”. Informacje wejściowe mogą zawierać opis, odbiorcę, kwotę, czas i wcześniejsze decyzje użytkownika.

Problem może być rozwiązany za pomocą:

- reguł słownikowych,
- klasycznych modeli klasyfikacji,
- metod wykorzystujących reprezentację tekstu,
- podejścia hybrydowego łączącego reguły i model.

Reguły stanowią dobrą metodę bazową, ponieważ są łatwe do wyjaśnienia. Model uczenia maszynowego powinien wykazać mierzalną poprawę względem tej metody.

## 3.4. Wykrywanie anomalii

Anomalia oznacza obserwację nietypową względem określonego kontekstu. Nie każda anomalia jest oszustwem. Przykładowo wysoka płatność za podróż może być prawidłowa, choć znacząco odbiega od codziennych wydatków użytkownika.

Moduł powinien więc generować wynik ryzyka i uzasadnienie, a nie niepodważalną decyzję. Typowe źródła sygnału to:

- kwota odbiegająca od historii,
- nowy odbiorca,
- nietypowa pora,
- seria transakcji w krótkim czasie,
- nagła zmiana lokalizacji,
- nowe urządzenie,
- nietypowe połączenie kategorii i kwoty.

## 3.5. Prognozowanie finansowe

Prognozowanie krótkoterminowe może dotyczyć sumy wydatków, salda, realizacji budżetu lub czasu osiągnięcia celu oszczędnościowego. Dane finansowe charakteryzują się sezonowością, płatnościami cyklicznymi i zdarzeniami nieregularnymi.

Model powinien zostać porównany z prostym punktem odniesienia, takim jak:

- wartość z poprzedniego okresu,
- średnia ruchoma,
- mediana z kilku poprzednich okresów.

Złożony model jest uzasadniony tylko wtedy, gdy poprawia wynik lub dostarcza dodatkowej wartości użytkowej.

## 3.6. System rekomendacji

W projekcie rekomendacja finansowa nie oznacza sprzedaży produktu bankowego. Jest to informacja wspierająca zarządzanie budżetem, na przykład ostrzeżenie o nietypowym wzroście kosztów.

Rekomendacja powinna zawierać:

- obserwację,
- porównanie z okresem bazowym,
- przewidywany skutek,
- proponowane działanie,
- wskazanie danych będących podstawą komunikatu.

## 3.7. Inteligentny asystent

Asystent pełni rolę interfejsu językowego do danych finansowych. Nie powinien samodzielnie generować zapytań do bazy ani otrzymywać nieograniczonego dostępu do wszystkich rekordów.

Bezpieczny przepływ zakłada rozpoznanie intencji, wykonanie kontrolowanego zapytania przez backend, agregację danych i dopiero późniejsze utworzenie odpowiedzi. Dzięki temu odpowiedź może być powiązana z konkretnymi wynikami, a zakres dostępu jest kontrolowany.

## 3.8. Kluczowe wyzwania

| Obszar | Wyzwanie | Odpowiedź projektowa |
|---|---|---|
| Dane | Brak rzeczywistych danych bankowych | Generator danych syntetycznych |
| Klasyfikacja | Nierówna liczba przykładów kategorii | Macro F1 i ważenie klas |
| Anomalie | Mało potwierdzonych oszustw | Metody nienadzorowane i scenariusze syntetyczne |
| Prognozy | Nieregularne zdarzenia | Krótki horyzont i porównanie z baseline |
| Asystent | Ryzyko nieprawdziwych odpowiedzi | Odpowiedzi oparte na kontrolowanych funkcjach |
| Prywatność | Wrażliwość danych | Minimalizacja i pseudonimizacja |
| Użyteczność | Zbyt wiele alertów | Priorytety i progi dopasowane do użytkownika |


---

# 4. Interesariusze i kontekst systemu

## 4.1. Interesariusze

| Interesariusz | Potrzeby | Ryzyka |
|---|---|---|
| Użytkownik | Bezpieczny dostęp, czytelne analizy, kontrola nad danymi | Błędne rekomendacje, fałszywe alarmy |
| Administrator | Monitorowanie systemu, zarządzanie kontami testowymi | Nadużycie uprawnień |
| Analityk bezpieczeństwa | Przegląd alertów i ich uzasadnień | Nadmiar alertów niskiej jakości |
| Autor projektu | Mierzalny eksperyment i wykonalna implementacja | Zbyt szeroki zakres |
| Promotor i recenzent | Spójność problemu, projektu, kodu i wyników | Brak związku AI z aplikacją |
| Zespół utrzymania | Powtarzalne wdrożenia, logi i diagnostyka | Brak obserwowalności |

## 4.2. Aktorzy systemu

### Klient

Korzysta z rachunków, transakcji, budżetów, prognoz, rekomendacji i asystenta. Może poprawiać kategorię transakcji oraz oznaczać alert jako prawidłowy lub błędny.

### Administrator

Zarządza kontami testowymi, obserwuje kondycję usług, przegląda logi audytowe i może dezaktywować konto. Nie ma domyślnego dostępu do treści wszystkich danych finansowych.

### Analityk bezpieczeństwa

Przegląda alerty, ich wynik ryzyka oraz cechy wpływające na ocenę. Może oznaczyć wynik jako potwierdzony incydent lub fałszywy alarm.

### Usługa AI

Jest aktorem technicznym. Przyjmuje przygotowane cechy i zwraca predykcję, wynik ryzyka, wersję modelu oraz informacje wyjaśniające.

### Dostawca powiadomień

Opcjonalny komponent techniczny odpowiedzialny za wysyłanie wiadomości e-mail lub powiadomień aplikacyjnych.

## 4.3. Diagram kontekstowy

```mermaid
flowchart LR
    U[Klient] -->|HTTPS| APP[Aplikacja AI Banking]
    A[Administrator] -->|Panel administracyjny| APP
    S[Analityk bezpieczeństwa] -->|Weryfikacja alertów| APP
    APP -->|Predykcje| ML[Usługa modeli AI]
    APP -->|Dane aplikacyjne| DB[(MongoDB replica set)]
    APP -->|Zadania i cache| R[(Redis)]
    APP -->|Powiadomienia| N[Dostawca powiadomień]
    APP -->|Logi i metryki| O[Monitoring]
```

## 4.4. Granice systemu

Wewnątrz systemu znajdują się:

- interfejs użytkownika,
- backend,
- baza danych,
- usługa modeli,
- mechanizm zadań asynchronicznych,
- monitoring aplikacyjny.

Poza granicami znajdują się:

- prawdziwe systemy bankowe,
- operatorzy płatności,
- systemy kartowe,
- rzeczywista identyfikacja klienta,
- zewnętrzne źródła danych kredytowych.

## 4.5. Założenia środowiskowe

- komunikacja odbywa się przez HTTPS w środowisku innym niż lokalne,
- użytkownik korzysta z nowoczesnej przeglądarki,
- baza danych i usługa modeli nie są publicznie dostępne,
- sekrety są dostarczane przez zmienne środowiskowe lub menedżer sekretów,
- system działa w strefie czasowej UTC po stronie backendu,
- wartości pieniężne są przechowywane jako typ dziesiętny, nie zmiennoprzecinkowy.


---

# 5. Wymagania funkcjonalne

## 5.1. Zasady identyfikacji

Każde wymaganie funkcjonalne posiada identyfikator `FR-XX`, priorytet i kryterium akceptacji. Priorytety określono metodą MoSCoW:

- **MUST** — wymaganie obowiązkowe dla wersji dyplomowej,
- **SHOULD** — wymaganie ważne, ale możliwe do ograniczenia,
- **COULD** — rozszerzenie opcjonalne,
- **WON'T** — poza zakresem bieżącej wersji.

## 5.2. Użytkownicy i uwierzytelnianie

| ID | Priorytet | Wymaganie | Kryterium akceptacji |
|---|---|---|---|
| FR-01 | MUST | System umożliwia rejestrację użytkownika | Poprawne dane tworzą aktywne konto; duplikat adresu e-mail jest odrzucany |
| FR-02 | MUST | System umożliwia logowanie | Poprawne dane tworzą sesję lub token; błędne dane zwracają kontrolowany błąd |
| FR-03 | MUST | System umożliwia wylogowanie | Po wylogowaniu token odświeżania lub sesja nie mogą zostać użyte ponownie |
| FR-04 | MUST | System umożliwia zmianę hasła | Zmiana wymaga potwierdzenia aktualnego hasła albo bezpiecznego procesu resetowania |
| FR-05 | SHOULD | System obsługuje drugi składnik uwierzytelnienia | Po włączeniu MFA logowanie wymaga poprawnego kodu jednorazowego |
| FR-06 | MUST | System kontroluje dostęp na podstawie ról | Klient nie może wykonać operacji administratora lub analityka |
| FR-07 | MUST | Użytkownik może przeglądać i aktualizować profil | Zmiana dozwolonych pól jest zapisywana i widoczna po ponownym odczycie |
| FR-08 | MUST | Użytkownik może zażądać usunięcia konta testowego | Konto zostaje oznaczone do usunięcia, a proces jest rejestrowany |

## 5.3. Rachunki

| ID | Priorytet | Wymaganie | Kryterium akceptacji |
|---|---|---|---|
| FR-09 | MUST | Użytkownik widzi listę własnych rachunków | API nie zwraca rachunków innych użytkowników |
| FR-10 | MUST | Użytkownik widzi saldo rachunku | Saldo odpowiada zaksięgowanym transakcjom lub zapisanej wartości kontrolnej |
| FR-11 | MUST | System obsługuje co najmniej jedną walutę bazową | Wszystkie kwoty mają przypisaną walutę |
| FR-12 | SHOULD | Użytkownik może nadać rachunkowi nazwę własną | Nazwa jest widoczna w panelu i możliwa do zmiany |
| FR-13 | SHOULD | System prezentuje zmianę salda w czasie | Użytkownik może wybrać zakres dat i zobaczyć serię wartości |

## 5.4. Transakcje

| ID | Priorytet | Wymaganie | Kryterium akceptacji |
|---|---|---|---|
| FR-14 | MUST | System wyświetla historię transakcji | Lista jest stronicowana i uporządkowana według daty |
| FR-15 | MUST | Użytkownik może filtrować transakcje | Działają filtry daty, kwoty, typu i kategorii |
| FR-16 | MUST | Użytkownik może wyszukiwać transakcje | Wyszukiwanie obejmuje opis i nazwę kontrahenta |
| FR-17 | MUST | System umożliwia dodanie transakcji testowej | Poprawna transakcja zostaje zapisana i wpływa na saldo |
| FR-18 | MUST | Operacja dodania transakcji jest idempotentna | Powtórzenie żądania z tym samym kluczem nie tworzy duplikatu |
| FR-19 | MUST | System waliduje kwotę, walutę i datę | Niepoprawne dane są odrzucane przed zapisem |
| FR-20 | SHOULD | Użytkownik może oznaczyć transakcję jako cykliczną | Oznaczenie jest widoczne w analizach i prognozach |
| FR-21 | SHOULD | System automatycznie wykrywa płatności cykliczne | Powtarzalne transakcje są grupowane według odbiorcy i okresu |

## 5.5. Klasyfikacja transakcji

| ID | Priorytet | Wymaganie | Kryterium akceptacji |
|---|---|---|---|
| FR-22 | MUST | System automatycznie przypisuje kategorię nowej transakcji | Po analizie transakcja ma kategorię i identyfikator modelu |
| FR-23 | MUST | System zapisuje poziom pewności klasyfikacji | Wynik należy do zakresu 0–1 albo jest oznaczony jako niedostępny |
| FR-24 | MUST | Użytkownik może poprawić kategorię | Korekta nie zmienia danych innych użytkowników i jest audytowana |
| FR-25 | SHOULD | System wykorzystuje korekty jako dane zwrotne | Korekty można wyeksportować do ponownego treningu |
| FR-26 | MUST | System udostępnia kategorię zastępczą | Brak wiarygodnej predykcji skutkuje kategorią „inne/nieznana” |

## 5.6. Wykrywanie anomalii

| ID | Priorytet | Wymaganie | Kryterium akceptacji |
|---|---|---|---|
| FR-27 | MUST | Każda nowa transakcja może zostać oceniona pod kątem anomalii | Wynik jest zapisany bez blokowania podstawowej operacji |
| FR-28 | MUST | System zapisuje wynik ryzyka | Wynik posiada skalę, próg i wersję modelu |
| FR-29 | MUST | System generuje alert po przekroczeniu progu | Alert jest widoczny dla właściciela i odpowiedniej roli |
| FR-30 | MUST | Alert zawiera uzasadnienie | Użytkownik widzi co najmniej dwa najważniejsze czynniki albo regułę |
| FR-31 | MUST | Użytkownik może potwierdzić lub odrzucić alert | Decyzja jest zapisywana jako informacja zwrotna |
| FR-32 | SHOULD | Analityk może zmieniać status alertu | Dozwolone statusy są jednoznacznie zdefiniowane |
| FR-33 | MUST | Niedostępność modelu nie blokuje zapisu transakcji | System zapisuje status „analiza oczekująca” lub stosuje fallback |

## 5.7. Budżety i cele oszczędnościowe

| ID | Priorytet | Wymaganie | Kryterium akceptacji |
|---|---|---|---|
| FR-34 | MUST | Użytkownik może utworzyć budżet miesięczny | Budżet ma kategorię, kwotę, okres i walutę |
| FR-35 | MUST | System oblicza wykorzystanie budżetu | Wartość odpowiada transakcjom w danej kategorii i okresie |
| FR-36 | MUST | System ostrzega o zbliżaniu się do limitu | Alert pojawia się po przekroczeniu ustalonego progu procentowego |
| FR-37 | MUST | Użytkownik może utworzyć cel oszczędnościowy | Cel zawiera nazwę, kwotę docelową i opcjonalny termin |
| FR-38 | MUST | System prezentuje postęp celu | Postęp jest obliczany na podstawie przypisanej kwoty lub rachunku |
| FR-39 | SHOULD | System prognozuje termin realizacji celu | Prognoza zawiera datę i informację o niepewności |

## 5.8. Prognozy i rekomendacje

| ID | Priorytet | Wymaganie | Kryterium akceptacji |
|---|---|---|---|
| FR-40 | MUST | System prognozuje wydatki do końca miesiąca | Wynik ma wartość, horyzont, datę obliczenia i wersję modelu |
| FR-41 | MUST | System prognozuje saldo końcowe | Prognoza uwzględnia saldo, cykliczne przychody i koszty |
| FR-42 | MUST | System prezentuje zakres niepewności lub komunikat o ograniczeniu | Użytkownik nie otrzymuje predykcji jako pewnego faktu |
| FR-43 | MUST | System generuje rekomendacje oparte na regułach i analizach | Rekomendacja ma typ, priorytet i uzasadnienie |
| FR-44 | MUST | Użytkownik może oznaczyć rekomendację jako przydatną lub nieprzydatną | Ocena jest zapisywana i dostępna w analizie jakości |
| FR-45 | SHOULD | System ogranicza liczbę podobnych komunikatów | Duplikaty w krótkim okresie są łączone lub pomijane |

## 5.9. Asystent finansowy

| ID | Priorytet | Wymaganie | Kryterium akceptacji |
|---|---|---|---|
| FR-46 | MUST | Użytkownik może zadawać pytania dotyczące własnych danych | Asystent nie ujawnia danych innych kont |
| FR-47 | MUST | Odpowiedź jest oparta na kontrolowanych funkcjach backendu | Model językowy nie wykonuje dowolnych zapytań ani potoków agregacji do bazy |
| FR-48 | MUST | Odpowiedź wskazuje okres i podstawę obliczenia | Użytkownik może ocenić, z jakich danych skorzystano |
| FR-49 | MUST | Asystent odmawia wykonania operacji wysokiego ryzyka bez potwierdzenia | Sam tekst rozmowy nie wykonuje przelewu ani zmiany limitu |
| FR-50 | SHOULD | System przechowuje historię rozmowy | Użytkownik może usunąć historię zgodnie z polityką retencji |
| FR-51 | MUST | Asystent komunikuje brak danych lub niepewność | Brak danych nie prowadzi do wymyślonej wartości |

## 5.10. Administracja i audyt

| ID | Priorytet | Wymaganie | Kryterium akceptacji |
|---|---|---|---|
| FR-52 | MUST | Administrator widzi stan usług | Panel pokazuje dostępność backendu, bazy i usługi AI |
| FR-53 | MUST | System prowadzi log audytowy | Rejestrowane są logowania, zmiany uprawnień, korekty i decyzje alertów |
| FR-54 | MUST | Log audytowy jest chroniony przed modyfikacją przez zwykłego użytkownika | API nie udostępnia operacji edycji wpisów audytowych |
| FR-55 | SHOULD | Administrator może dezaktywować konto testowe | Dezaktywowane konto nie może się zalogować |
| FR-56 | SHOULD | System udostępnia statystyki jakości modeli | Widoczne są wersje, liczba predykcji i informacje zwrotne |


---

# 6. Wymagania niefunkcjonalne

## 6.1. Bezpieczeństwo

| ID | Priorytet | Wymaganie | Sposób weryfikacji |
|---|---|---|---|
| NFR-01 | MUST | Hasła są przechowywane wyłącznie jako odporne skróty z solą | Inspekcja kodu i test logowania |
| NFR-02 | MUST | Komunikacja produkcyjna wykorzystuje TLS | Test konfiguracji reverse proxy |
| NFR-03 | MUST | Każdy chroniony zasób podlega autoryzacji | Testy prób odczytu cudzych danych |
| NFR-04 | MUST | Tokeny i sekrety nie są zapisywane w logach | Test logów i przegląd konfiguracji |
| NFR-05 | MUST | Dane wejściowe są walidowane schematami | Testy negatywne API |
| NFR-06 | MUST | System ogranicza częstotliwość logowania i wybranych operacji | Test rate limiting |
| NFR-07 | MUST | Operacje administracyjne są audytowane | Test obecności wpisów audytowych |
| NFR-08 | SHOULD | Konto jest czasowo blokowane po serii nieudanych logowań | Test scenariusza blokady |
| NFR-09 | MUST | Zależności są skanowane pod kątem znanych podatności | Raport CI |

## 6.2. Prywatność

| ID | Priorytet | Wymaganie | Sposób weryfikacji |
|---|---|---|---|
| NFR-10 | MUST | System wykorzystuje wyłącznie dane syntetyczne lub formalnie zanonimizowane | Kontrola źródła zbiorów |
| NFR-11 | MUST | Dane są zbierane zgodnie z zasadą minimalizacji | Przegląd modelu danych |
| NFR-12 | MUST | Użytkownik może usunąć historię rozmów i dane opcjonalne | Test funkcjonalny |
| NFR-13 | MUST | Dane różnych użytkowników są logicznie odseparowane | Testy izolacji tenantów/użytkowników |
| NFR-14 | SHOULD | Dane treningowe są pseudonimizowane | Inspekcja procesu eksportu |
| NFR-15 | MUST | Okres retencji danych jest opisany i konfigurowalny | Przegląd konfiguracji i dokumentacji |

## 6.3. Wydajność

Wartości dotyczą środowiska testowego z jednym węzłem aplikacji i typowym zestawem danych projektu.

| ID | Priorytet | Wymaganie | Kryterium |
|---|---|---|---|
| NFR-16 | MUST | 95. percentyl odpowiedzi podstawowego API nie przekracza 500 ms | Test obciążeniowy dla odczytu rachunków i transakcji |
| NFR-17 | MUST | Zapis transakcji wraz z analizą synchroniczną nie przekracza 1500 ms | Pomiar end-to-end |
| NFR-18 | SHOULD | Odpowiedź asystenta pojawia się w czasie poniżej 5 s | Test dla typowych pytań |
| NFR-19 | MUST | Lista transakcji jest stronicowana | Test dla co najmniej 100 000 rekordów syntetycznych |
| NFR-20 | SHOULD | Często używane agregaty mogą być buforowane | Test poprawności unieważniania cache |

## 6.4. Dostępność i niezawodność

| ID | Priorytet | Wymaganie | Sposób weryfikacji |
|---|---|---|---|
| NFR-21 | MUST | Niedostępność usługi AI nie blokuje logowania i odczytu danych | Test awarii komponentu ML |
| NFR-22 | MUST | Krytyczne operacje bazy są wykonywane transakcyjnie | Test rollbacku |
| NFR-23 | MUST | System posiada endpointy kontroli stanu | Test `/health` i `/ready` |
| NFR-24 | SHOULD | Zadania okresowe mogą zostać ponowione po błędzie | Test mechanizmu retry |
| NFR-25 | MUST | Kopia bazy może zostać odtworzona w środowisku testowym | Próba `mongorestore` |

## 6.5. Użyteczność i dostępność cyfrowa

| ID | Priorytet | Wymaganie | Sposób weryfikacji |
|---|---|---|---|
| NFR-26 | MUST | Interfejs jest responsywny dla telefonu i komputera | Test widoków referencyjnych |
| NFR-27 | MUST | Alerty nie opierają znaczenia wyłącznie na kolorze | Przegląd interfejsu |
| NFR-28 | MUST | Elementy formularzy posiadają etykiety | Audyt dostępności |
| NFR-29 | SHOULD | Podstawowe funkcje są obsługiwane klawiaturą | Test manualny |
| NFR-30 | MUST | Komunikaty AI zawierają uzasadnienie i poziom niepewności | Test treści interfejsu |
| NFR-31 | SHOULD | Użytkownik może ukryć rekomendację | Test scenariusza |

## 6.6. Utrzymywalność

| ID | Priorytet | Wymaganie | Sposób weryfikacji |
|---|---|---|---|
| NFR-32 | MUST | Kod jest podzielony na moduły domenowe | Przegląd struktury repozytorium |
| NFR-33 | MUST | API posiada wersjonowanie | Endpointy pod prefiksem `/api/v1` |
| NFR-34 | MUST | Zmiany schematu bazy są wykonywane przez migracje | Obecność i test migracji |
| NFR-35 | MUST | Kod przechodzi automatyczne testy i lint | Pipeline CI |
| NFR-36 | MUST | Konfiguracja jest oddzielona od kodu | Zmienne środowiskowe |
| NFR-37 | SHOULD | Kluczowe decyzje są zapisywane jako ADR | Katalog `docs/adr` |

## 6.7. Wymagania dotyczące modeli AI

| ID | Priorytet | Wymaganie | Sposób weryfikacji |
|---|---|---|---|
| NFR-38 | MUST | Każda predykcja jest powiązana z wersją modelu | Kontrola rekordu predykcji |
| NFR-39 | MUST | Zestaw treningowy, walidacyjny i testowy są rozdzielone | Inspekcja pipeline'u |
| NFR-40 | MUST | Model jest porównany z metodą bazową | Raport eksperymentu |
| NFR-41 | MUST | Metryki uwzględniają niezrównoważenie klas | Macro F1, PR-AUC lub odpowiednik |
| NFR-42 | MUST | System rejestruje informację zwrotną użytkownika | Test korekt i alertów |
| NFR-43 | SHOULD | Jakość modelu jest monitorowana względem czasu | Raport driftu lub analiza okresowa |
| NFR-44 | MUST | Model nie wykonuje samodzielnie nieodwracalnej operacji | Test architektury i uprawnień |

## 6.8. Wymagania dotyczące MongoDB

| ID | Priorytet | Wymaganie | Sposób weryfikacji |
|---|---|---|---|
| NFR-45 | MUST | Krytyczne kolekcje posiadają walidatory JSON Schema | Inspekcja konfiguracji MongoDB |
| NFR-46 | MUST | Środowisko obsługujące operacje finansowe działa jako replica set | Test transakcji wielodokumentowej |
| NFR-47 | MUST | Klucze idempotencji i wersje predykcji są chronione unikalnymi indeksami | Test duplikatu |
| NFR-48 | MUST | API nie przyjmuje surowych filtrów ani operatorów MongoDB | Testy NoSQL injection |
| NFR-49 | SHOULD | Krytyczne zapytania używają zaplanowanych indeksów | Analiza `explain("executionStats")` |

## 6.9. Kryteria jakości dokumentacji

- każdy diagram ma opis i odniesienie do implementacji,
- wymagania posiadają identyfikatory,
- przypadki użycia wskazują wymagania,
- testy są powiązane z kryteriami akceptacji,
- dokumentacja nie przedstawia niewykonanych pomiarów jako faktów,
- zmiany architektury są odnotowywane w rejestrze decyzji.


---

# 7. Przypadki użycia

## 7.1. Diagram przypadków użycia

```mermaid
flowchart LR
    C[Klient]
    A[Administrator]
    S[Analityk bezpieczeństwa]

    subgraph SYS[AI Banking]
      UC1((Rejestracja i logowanie))
      UC2((Przegląd rachunków))
      UC3((Przegląd transakcji))
      UC4((Dodanie transakcji testowej))
      UC5((Korekta kategorii))
      UC6((Zarządzanie budżetem))
      UC7((Zarządzanie celem))
      UC8((Przegląd prognoz))
      UC9((Przegląd rekomendacji))
      UC10((Rozmowa z asystentem))
      UC11((Weryfikacja alertu))
      UC12((Monitorowanie systemu))
      UC13((Zarządzanie kontami))
    end

    C --> UC1
    C --> UC2
    C --> UC3
    C --> UC4
    C --> UC5
    C --> UC6
    C --> UC7
    C --> UC8
    C --> UC9
    C --> UC10
    C --> UC11
    S --> UC11
    S --> UC12
    A --> UC12
    A --> UC13
```

## 7.2. UC-01 — Rejestracja użytkownika

**Aktor główny:** Klient  
**Warunki wstępne:** Użytkownik nie posiada konta dla wskazanego adresu e-mail.  
**Wyzwalacz:** Wybranie opcji „Utwórz konto”.

### Scenariusz podstawowy

1. Użytkownik wprowadza adres e-mail, hasło i wymagane dane profilu.
2. Interfejs wykonuje wstępną walidację.
3. Backend ponownie waliduje dane.
4. System sprawdza unikalność adresu e-mail.
5. Hasło zostaje zapisane jako bezpieczny skrót.
6. System tworzy konto i wpis audytowy.
7. Użytkownik otrzymuje potwierdzenie utworzenia konta.

### Scenariusze alternatywne

- Adres e-mail istnieje — system zwraca komunikat bez ujawniania dodatkowych danych.
- Hasło nie spełnia polityki — formularz wskazuje wymagania.
- Błąd zapisu — transakcja bazy zostaje wycofana.

**Wymagania:** FR-01, FR-06, NFR-01, NFR-05.

## 7.3. UC-02 — Logowanie

**Aktor główny:** Klient  
**Warunki wstępne:** Konto jest aktywne.  
**Wyzwalacz:** Wysłanie formularza logowania.

### Scenariusz podstawowy

1. Użytkownik podaje adres e-mail i hasło.
2. System porównuje hasło z zapisanym skrótem.
3. Jeżeli MFA jest aktywne, system prosi o kod.
4. System tworzy sesję lub parę tokenów.
5. Zdarzenie logowania jest zapisywane w audycie.
6. Użytkownik zostaje przekierowany do panelu.

### Scenariusze alternatywne

- Nieprawidłowe dane — zwracany jest ogólny komunikat.
- Konto zablokowane — logowanie zostaje odrzucone.
- Przekroczony limit prób — system stosuje czasowe ograniczenie.

**Wymagania:** FR-02, FR-05, NFR-06, NFR-08.

## 7.4. UC-03 — Dodanie i analiza transakcji

**Aktor główny:** Klient  
**Aktor wspierający:** Usługa AI  
**Warunki wstępne:** Użytkownik jest zalogowany i posiada rachunek.

### Scenariusz podstawowy

1. Użytkownik wprowadza dane transakcji testowej.
2. Backend waliduje dane i prawo dostępu do rachunku.
3. Backend sprawdza klucz idempotencji.
4. Transakcja zostaje zapisana, a saldo zaktualizowane w jednej transakcji bazy.
5. System przygotowuje cechy do klasyfikacji i detekcji anomalii.
6. Usługa AI zwraca kategorię, pewność, wynik ryzyka i wersję modelu.
7. Wynik predykcji zostaje zapisany.
8. Po przekroczeniu progu tworzony jest alert.
9. Interfejs pokazuje transakcję wraz z wynikiem analizy.

### Scenariusz degradacji

Jeżeli usługa AI jest niedostępna:

1. transakcja nadal zostaje zapisana,
2. otrzymuje status analizy „oczekująca”,
3. zadanie ponownej analizy trafia do kolejki,
4. użytkownik widzi informację o czasowym braku wyniku.

**Wymagania:** FR-17–FR-19, FR-22–FR-23, FR-27–FR-33, NFR-21–NFR-24.

## 7.5. UC-04 — Korekta kategorii

1. Użytkownik otwiera szczegóły własnej transakcji.
2. Wybiera nową kategorię.
3. System sprawdza uprawnienie i zapisuje korektę.
4. Oryginalna predykcja pozostaje w historii.
5. System zapisuje informację zwrotną do przyszłego treningu.

**Warunek końcowy:** Aktualna kategoria transakcji odpowiada decyzji użytkownika, a historia modelu nie została utracona.

**Wymagania:** FR-24, FR-25, NFR-38, NFR-42.

## 7.6. UC-05 — Utworzenie budżetu

1. Użytkownik wybiera okres, kategorię i kwotę limitu.
2. System waliduje walutę i dodatnią wartość.
3. Budżet zostaje zapisany.
4. System oblicza aktualne wykorzystanie.
5. Po przekroczeniu progów 80% i 100% może utworzyć odpowiednie komunikaty.

**Wymagania:** FR-34–FR-36.

## 7.7. UC-06 — Przegląd prognozy

1. Użytkownik otwiera panel prognoz.
2. Backend pobiera aktualne saldo, historię i płatności cykliczne.
3. Usługa AI generuje prognozę na określony horyzont.
4. System zapisuje wynik z wersją modelu.
5. Interfejs prezentuje wartość, zakres niepewności i założenia.

**Scenariusz alternatywny:** Przy zbyt krótkiej historii system wyświetla metodę uproszczoną albo informację o braku wystarczających danych.

**Wymagania:** FR-40–FR-42, NFR-38–NFR-40.

## 7.8. UC-07 — Rozmowa z asystentem

1. Użytkownik wpisuje pytanie, np. „Ile wydałem na transport w czerwcu?”.
2. System klasyfikuje intencję i wydobywa parametry.
3. Backend wybiera dozwoloną funkcję analityczną.
4. Funkcja pobiera wyłącznie dane zalogowanego użytkownika.
5. Wynik zostaje przekazany do generatora odpowiedzi.
6. Użytkownik otrzymuje odpowiedź z zakresem dat i wartością.
7. System zapisuje metadane zapytania zgodnie z polityką retencji.

### Warunki bezpieczeństwa

- brak dowolnych zapytań do bazy lub potoków agregacji generowanych przez model,
- brak dostępu do sekretów i danych innych użytkowników,
- operacje modyfikujące wymagają oddzielnego potwierdzenia,
- brak danych skutkuje jawnym komunikatem, nie wymyśloną odpowiedzią.

**Wymagania:** FR-46–FR-51.

## 7.9. UC-08 — Weryfikacja alertu

1. Klient lub analityk otwiera alert.
2. System pokazuje transakcję, wynik ryzyka, próg i uzasadnienie.
3. Aktor oznacza alert jako potwierdzony, prawidłowy albo wymagający dalszej analizy.
4. System zapisuje decyzję, autora i czas.
5. Informacja może zostać wykorzystana w ocenie modelu.

**Wymagania:** FR-29–FR-32, NFR-42.

## 7.10. UC-09 — Monitorowanie systemu

1. Administrator otwiera panel techniczny.
2. System prezentuje stan backendu, bazy, kolejki i usługi AI.
3. Administrator widzi liczbę błędów oraz czas odpowiedzi.
4. Administrator może przejść do logów bez dostępu do sekretów.

**Wymagania:** FR-52–FR-56, NFR-23.


---

# 8. Macierz śledzenia wymagań

## 8.1. Cel macierzy

Macierz śledzenia pokazuje związek między celami pracy, wymaganiami, komponentami i testami. Zapobiega sytuacji, w której funkcja istnieje wyłącznie w opisie albo kod nie ma uzasadnienia w wymaganiach.

## 8.2. Powiązanie głównych funkcji

| Obszar | Cele | Wymagania | Komponent | Testy |
|---|---|---|---|---|
| Uwierzytelnianie | C-04 | FR-01–FR-08, NFR-01–NFR-09 | Backend/Auth, Frontend | UT-AUTH, IT-AUTH, SEC-AUTH |
| Rachunki | C-04 | FR-09–FR-13 | Backend/Accounts, DB | UT-ACC, IT-ACC |
| Transakcje | C-04 | FR-14–FR-21, NFR-22, NFR-45–NFR-49 | Backend/Transactions, MongoDB | UT-TXN, IT-TXN, PERF-TXN, SEC-NOSQL |
| Klasyfikacja | C-05 | FR-22–FR-26, NFR-38–NFR-42 | ML/Classifier | ML-CLS, IT-ML |
| Anomalie | C-06 | FR-27–FR-33 | ML/Anomaly, Alerts | ML-ANM, IT-ALERT |
| Budżety | C-04 | FR-34–FR-39 | Backend/Budgets | UT-BUD, E2E-BUD |
| Prognozy | C-07 | FR-40–FR-42 | ML/Forecast | ML-FRC, E2E-FRC |
| Rekomendacje | C-08 | FR-43–FR-45 | Recommendation Engine | UT-REC, UX-REC |
| Asystent | C-08 | FR-46–FR-51 | Assistant Orchestrator | IT-AST, SEC-AST, UX-AST |
| Administracja | C-04 | FR-52–FR-56, NFR-25, NFR-46 | Admin, Monitoring, MongoDB | SEC-ADM, OPS-HLT, OPS-BACKUP |

## 8.3. Pokrycie pytań badawczych

| Pytanie | Dane | Eksperyment | Wynik wymagany do odpowiedzi |
|---|---|---|---|
| PB-01 | Opisy, odbiorcy, kwoty, czas, kategorie | Analiza cech i ablation study | Ranking cech i zmiana macro F1 |
| PB-02 | Oznaczone transakcje | Porównanie baseline, LR, RF/XGBoost | Tabela metryk, czas predykcji, interpretowalność |
| PB-03 | Transakcje normalne i syntetyczne anomalie | Isolation Forest, LOF, reguły | PR-AUC, recall, fałszywe alarmy |
| PB-04 | Alerty i feedback użytkownika | Analiza progów | Liczba alertów na użytkownika i precision |
| PB-05 | Szeregi wydatków | Baseline vs model prognostyczny | MAE/RMSE dla tego samego horyzontu |
| PB-06 | Rekomendacje i testy użytkowników | Badanie użyteczności | Ocena zrozumiałości i przydatności |
| PB-07 | Testy awarii usługi AI | Test odporności | Dostępność funkcji podstawowych i czas odzyskania |

## 8.4. Identyfikatory testów

| Prefiks | Typ testu |
|---|---|
| UT | jednostkowy |
| IT | integracyjny |
| E2E | systemowy end-to-end |
| SEC | bezpieczeństwa |
| PERF | wydajnościowy |
| ML | eksperyment modelu |
| UX | użyteczności |
| OPS | operacyjny i wdrożeniowy |

## 8.5. Zasada akceptacji

Wymaganie może zostać oznaczone jako zrealizowane dopiero wtedy, gdy:

1. istnieje implementacja,
2. istnieje test lub udokumentowana weryfikacja manualna,
3. test zakończył się powodzeniem,
4. dokumentacja odpowiada rzeczywistemu zachowaniu,
5. nie istnieje otwarty błąd krytyczny dotyczący wymagania.

## 8.6. Minimalne pokrycie wersji dyplomowej

Wersja przekazywana do oceny musi realizować wszystkie wymagania oznaczone jako `MUST`. Wymagania `SHOULD` mogą zostać ograniczone, ale ich brak powinien zostać opisany w rozdziale dotyczącym ograniczeń i dalszego rozwoju.


---

# 9. Architektura systemu

## 9.1. Styl architektoniczny

System wykorzystuje **modularny monolit dla logiki biznesowej**, **wydzieloną usługę modeli AI** oraz **MongoDB jako główną bazę dokumentową**. Jest to kompromis pomiędzy prostotą wdrożenia, możliwością zachowania spójności danych i czytelnym rozdzieleniem odpowiedzialności.

Pełna architektura mikroserwisowa nie jest uzasadniona skalą projektu dyplomowego. Zwiększyłaby liczbę problemów infrastrukturalnych bez proporcjonalnej korzyści badawczej. Osobna usługa AI jest jednak celowa, ponieważ modele mają inny cykl życia, zależności i wymagania sprzętowe niż pozostała część aplikacji.

MongoDB pełni rolę systemu przechowywania:

- użytkowników i sesji,
- rachunków i sald,
- niezmiennej historii transakcji,
- wyników modeli i alertów,
- budżetów, celów oraz rekomendacji,
- konwersacji asystenta,
- zdarzeń audytowych.

Dla operacji modyfikujących kilka dokumentów wykorzystywane są transakcje wielodokumentowe. Środowisko lokalne uruchamia MongoDB jako jednoelementowy replica set, ponieważ transakcje i Change Streams wymagają odpowiedniego typu wdrożenia.

## 9.2. Widok komponentów

```mermaid
flowchart TB
    subgraph CLIENT[Warstwa kliencka]
      WEB[React / TypeScript]
    end

    subgraph APP[Backend aplikacji]
      API[REST API]
      AUTH[Auth i role]
      DOM[Moduły domenowe]
      AST[Orkiestrator asystenta]
      JOB[Zadania asynchroniczne]
      REPO[Repozytoria PyMongo Async]
    end

    subgraph ML[Usługa AI]
      FEAT[Przygotowanie cech]
      CLS[Klasyfikator]
      ANM[Detektor anomalii]
      FRC[Prognozowanie]
      REG[Rejestr modeli]
    end

    DB[(MongoDB replica set)]
    REDIS[(Redis)]
    OBS[Logi / metryki]

    WEB -->|HTTPS/JSON| API
    API --> AUTH
    API --> DOM
    API --> AST
    AUTH --> REPO
    DOM --> REPO
    AST --> DOM
    REPO --> DB
    DOM -->|Predykcja| FEAT
    FEAT --> CLS
    FEAT --> ANM
    FEAT --> FRC
    CLS --> REG
    ANM --> REG
    FRC --> REG
    JOB --> REDIS
    JOB --> DB
    JOB --> ML
    DB -. Change Streams .-> JOB
    API --> OBS
    ML --> OBS
    JOB --> OBS
```

## 9.3. Moduły backendu

### Auth

Odpowiada za rejestrację, logowanie, tokeny, zmianę hasła, role i blokady. Nie zawiera logiki rachunków ani modeli. Dokumenty sesji mogą mieć indeks TTL, dzięki któremu wygasłe sesje są usuwane automatycznie.

### Users

Zarządza profilem, preferencjami, zgodami, retencją i żądaniem usunięcia danych. Dane uwierzytelniające są oddzielone logicznie od opcjonalnych preferencji użytkownika.

### Accounts

Udostępnia rachunki, saldo i status. Pole `balance_minor` jest materializowanym stanem służącym do szybkiego odczytu. Każda operacja zmieniająca saldo musi jednocześnie utworzyć dokument transakcji i zaktualizować saldo w jednej transakcji MongoDB.

### Transactions

Zapisuje i wyszukuje transakcje, obsługuje idempotencję, przygotowuje dane do analizy i inicjuje zadania ML. Dokumenty transakcji są traktowane jako append-only: dane źródłowe nie są nadpisywane, a korekty kategorii i wyniki modeli zachowują historię zmian.

### Budgets

Oblicza wykorzystanie limitów według kategorii i okresu. Do raportowania może używać potoków agregacji MongoDB, jednak zapytania są definiowane w kodzie backendu, a nie generowane dowolnie przez model językowy.

### Goals

Przechowuje cele oszczędnościowe i postęp. Prognozowany termin jest dostarczany przez moduł analityczny.

### Alerts

Zarządza alertami, statusem, potwierdzeniem użytkownika i historią decyzji. Alert posiada referencję do transakcji i predykcji, ale kopiuje jedynie minimalny zestaw danych potrzebny do szybkiego wyświetlenia.

### Recommendations

Łączy reguły biznesowe, wyniki analiz i preferencje użytkownika. Odpowiada za deduplikację komunikatów oraz okres ważności rekomendacji.

### Assistant

Rozpoznaje intencję, wywołuje dozwolone funkcje i formatuje odpowiedź. Nie pozwala modelowi na wykonywanie dowolnych zapytań, operatorów MongoDB ani potoków agregacji. Model otrzymuje wyłącznie zagregowany wynik przygotowany przez backend.

### Audit

Rejestruje zdarzenia istotne z punktu widzenia bezpieczeństwa i rozliczalności. Kolekcja audytowa jest append-only, a polityka retencji jest jawnie skonfigurowana.

## 9.4. Warstwa dostępu do MongoDB

Backend korzysta z oficjalnego sterownika **PyMongo Async**. Warstwa repozytoriów izoluje logikę domenową od szczegółów bazy i odpowiada za:

- serializację UUID i dat,
- walidację identyfikatorów,
- kontrolę sesji i transakcji,
- budowę bezpiecznych filtrów,
- paginację kursorową,
- obsługę indeksów i błędów unikalności,
- mapowanie dokumentów na modele domenowe.

Modele Pydantic walidują dane wejściowe i wyjściowe. MongoDB dodatkowo wykorzystuje walidatory JSON Schema dla krytycznych kolekcji. Elastyczny schemat dokumentów nie oznacza dowolnego schematu danych.

## 9.5. Granice usługi AI

Usługa AI przyjmuje tylko dane potrzebne do predykcji. Nie przechowuje haseł, tokenów ani pełnego profilu użytkownika. Do identyfikacji kontekstu może używać pseudonimowego identyfikatora.

Każda odpowiedź zawiera:

- wynik predykcji,
- poziom pewności lub wynik ryzyka,
- wersję modelu,
- czas wykonania,
- wybrane informacje wyjaśniające,
- kod statusu analizy.

Wynik jest zapisywany w osobnej kolekcji `model_predictions`. Pozwala to odtworzyć historię modelu bez nadpisywania danych źródłowych transakcji.

## 9.6. Przepływ analizy transakcji

```mermaid
sequenceDiagram
    actor U as Użytkownik
    participant F as Frontend
    participant B as Backend
    participant D as MongoDB
    participant M as Usługa AI
    participant Q as Kolejka

    U->>F: Dodaje transakcję
    F->>B: POST /transactions + Idempotency-Key
    B->>B: Walidacja i autoryzacja
    B->>D: Start session + transaction
    B->>D: Insert transaction + update account balance
    D-->>B: Commit
    B->>M: Klasyfikacja i anomaly score
    alt Usługa AI dostępna
        M-->>B: Wyniki + wersje modeli
        B->>D: Zapis predykcji i ewentualnego alertu
    else Usługa AI niedostępna
        B->>D: Status analizy = pending
        B->>Q: Zadanie ponownej analizy
    end
    B-->>F: Transakcja i status analizy
    F-->>U: Aktualizacja widoku
```

## 9.7. Transakcje finansowe

Operacja wpływająca na saldo jest realizowana według następującego wzorca:

1. backend rozpoczyna sesję MongoDB,
2. sprawdza klucz idempotencji,
3. odczytuje rachunek i weryfikuje właściciela,
4. atomowo aktualizuje saldo z warunkiem wersji lub dostępnych środków,
5. tworzy dokument transakcji,
6. tworzy wpis audytowy,
7. zatwierdza transakcję bazy,
8. po zatwierdzeniu inicjuje analizę AI.

Model AI nie uczestniczy w zatwierdzaniu operacji finansowej. Jego niedostępność nie może prowadzić do częściowego zapisu salda lub historii.

## 9.8. Change Streams i przetwarzanie zdarzeń

Change Streams mogą obserwować nowe dokumenty w kolekcji `transactions`. Worker filtruje zdarzenia `insert` i uruchamia analizę asynchroniczną. Mechanizm jest opcjonalny; podstawowy wariant może używać jawnego zadania po udanym zapisie.

W przypadku Change Streams worker musi przechowywać resume token i być odporny na ponowne dostarczenie zdarzenia. Każda analiza posiada deterministyczny klucz, np. `transaction_id + prediction_type + model_version`, chroniony unikalnym indeksem.

## 9.9. Architektura wdrożenia

```mermaid
flowchart LR
    BROWSER[Przeglądarka] --> RP[Reverse proxy / TLS]
    RP --> FRONT[Frontend statyczny]
    RP --> BACK[Backend API]
    BACK --> DB[(MongoDB replica set)]
    BACK --> CACHE[(Redis)]
    BACK --> ML[ML Service]
    WORKER[Worker] --> CACHE
    WORKER --> DB
    WORKER --> ML
    DB -. Change Streams .-> WORKER
    BACK --> MON[Monitoring]
    ML --> MON
    WORKER --> MON
```

W środowisku lokalnym wszystkie komponenty mogą działać w Docker Compose. W środowisku demonstracyjnym MongoDB, Redis i usługa AI pozostają w sieci prywatnej. Publicznie udostępniony jest wyłącznie reverse proxy.

## 9.10. Mechanizmy odporności

- timeout komunikacji z usługą AI,
- ograniczona liczba ponowień,
- circuit breaker lub czasowe wyłączenie wywołań po serii błędów,
- status `pending` dla analiz odroczonych,
- idempotencja operacji tworzących,
- transakcje wielodokumentowe MongoDB,
- atomowe aktualizacje pojedynczych dokumentów,
- kontrola gotowości usług,
- bezpieczny fallback do reguł bazowych,
- resume token dla Change Streams,
- unikalne indeksy chroniące przed duplikacją.

## 9.11. Obserwowalność

System powinien gromadzić:

- liczbę żądań i błędów,
- czas odpowiedzi endpointów,
- czas operacji MongoDB,
- liczbę aktywnych połączeń,
- czas predykcji,
- liczbę analiz oczekujących,
- opóźnienie workera względem Change Stream,
- wersje aktywnych modeli,
- liczbę alertów według poziomu ryzyka,
- liczbę korekt kategorii,
- wykorzystanie zasobów.

Logi techniczne i log audytowy mają różne cele. Log techniczny służy diagnostyce, a audytowy odtworzeniu istotnych działań użytkownika i administratora.


---

# 10. Model danych MongoDB

## 10.1. Założenia

System wykorzystuje MongoDB jako główną dokumentową bazę danych. Model łączy:

- **dokumenty osadzone** dla małych, ściśle powiązanych struktur odczytywanych razem,
- **referencje** dla danych rosnących niezależnie, współdzielonych albo posiadających osobny cykl życia,
- **transakcje wielodokumentowe** dla operacji wymagających atomowej zmiany kilku kolekcji,
- **walidatory JSON Schema** dla krytycznych kolekcji,
- **indeksy unikalne, złożone i TTL** dla integralności oraz wydajności.

Transakcje finansowe nie są osadzane w tablicy rachunku. Taka tablica rosłaby bez ograniczenia i prowadziłaby do zbyt dużych dokumentów. Każda operacja finansowa jest osobnym dokumentem w kolekcji `transactions` i zawiera referencję do rachunku oraz użytkownika.

Dokument źródłowy transakcji jest traktowany jako append-only. Korekty kategorii, predykcje i decyzje dotyczące alertów zachowują własną historię.

## 10.2. Identyfikatory

Rekomendowanym identyfikatorem publicznym jest UUID zapisany w BSON jako typ binarny UUID. Backend musi używać standardowej reprezentacji UUID. Alternatywnie można zastosować `ObjectId`, lecz format identyfikatora nie stanowi zabezpieczenia — każdorazowo wymagane jest sprawdzenie właściciela zasobu.

W dokumentacji API identyfikatory są prezentowane jako tekst w formacie UUID.

## 10.3. Wartości pieniężne

Kwoty są przechowywane jako liczby całkowite w najmniejszej jednostce waluty:

```json
{
  "amount_minor": 425050,
  "currency": "PLN"
}
```

Wartość `425050` oznacza `4250,50 PLN`. Takie podejście eliminuje błędy zmiennoprzecinkowe. System utrzymuje tabelę konfiguracji walut zawierającą liczbę miejsc dziesiętnych. Dla walut wymagających większej precyzji dopuszczalny jest BSON `Decimal128`, jednak w prototypie podstawowym stosowane są jednostki minor.

## 10.4. Mapa kolekcji

```mermaid
flowchart TB
    U[(users)] -->|user_id| A[(accounts)]
    U -->|user_id| S[(user_sessions)]
    U -->|user_id| B[(budgets)]
    U -->|user_id| G[(saving_goals)]
    U -->|user_id| R[(recommendations)]
    U -->|user_id| C[(assistant_conversations)]
    U -->|actor_id| L[(audit_logs)]

    A -->|account_id| T[(transactions)]
    T -->|transaction_id| P[(model_predictions)]
    T -->|transaction_id| AL[(security_alerts)]
    P -->|prediction_id| AL
    MV[(model_versions)] -->|model_version_id| P
    C -->|conversation_id| M[(assistant_messages)]
```

## 10.5. Kolekcja `users`

Przechowuje dane konta, rolę, status i niewielki dokument preferencji.

```json
{
  "_id": "UUID",
  "email_normalized": "student@example.com",
  "password_hash": "$argon2id$...",
  "roles": ["client"],
  "status": "active",
  "profile": {
    "first_name": "Jan",
    "last_name": "Kowalski"
  },
  "preferences": {
    "language": "pl",
    "base_currency": "PLN",
    "notifications_enabled": true
  },
  "created_at": "2026-07-23T12:00:00Z",
  "updated_at": "2026-07-23T12:00:00Z"
}
```

Wymagane zabezpieczenia:

- unikalny indeks na `email_normalized`,
- zakaz zwracania `password_hash` przez API,
- ograniczony zbiór wartości `roles` i `status`,
- osobna procedura usuwania lub anonimizacji danych.

## 10.6. Kolekcja `accounts`

```json
{
  "_id": "UUID",
  "user_id": "UUID",
  "account_number_masked": "PL••••••7890",
  "account_number_hash": "sha256:...",
  "name": "Rachunek główny",
  "currency": "PLN",
  "balance_minor": 425050,
  "version": 12,
  "status": "active",
  "created_at": "2026-07-23T12:00:00Z",
  "updated_at": "2026-07-23T12:15:00Z"
}
```

Pole `version` umożliwia optymistyczną kontrolę współbieżności. Saldo jest stanem materializowanym i powinno być okresowo porównywane z sumą historii transakcji w ramach testów integralności.

## 10.7. Kolekcja `transactions`

```json
{
  "_id": "UUID",
  "user_id": "UUID",
  "account_id": "UUID",
  "idempotency_key": "9ba02d1e-...",
  "type": "debit",
  "amount_minor": 3499,
  "currency": "PLN",
  "counterparty": {
    "display_name": "Example Market",
    "normalized_name": "example_market"
  },
  "description": "Płatność kartą",
  "category": {
    "code": "food",
    "source": "ai",
    "confidence": 0.94,
    "model_version": "category-1.2.0",
    "corrected_by_user": false
  },
  "analysis_status": "completed",
  "booked_at": "2026-07-23T10:15:00Z",
  "created_at": "2026-07-23T10:15:04Z"
}
```

Dane źródłowe `type`, `amount_minor`, `currency`, `account_id` i `booked_at` nie powinny być modyfikowane po zatwierdzeniu. Korekta błędnej operacji jest realizowana przez dokument korygujący, a nie przez cichą zmianę historii.

Bieżąca kategoria może być osadzona w transakcji dla szybkiego odczytu, natomiast pełna historia predykcji znajduje się w `model_predictions`.

## 10.8. Kolekcja `model_versions`

```json
{
  "_id": "UUID",
  "name": "transaction-category",
  "task_type": "classification",
  "version": "1.2.0",
  "trained_at": "2026-07-15T08:00:00Z",
  "dataset_fingerprint": "sha256:...",
  "metrics": {
    "macro_f1": 0.86,
    "accuracy": 0.91
  },
  "artifact_uri": "models/category/1.2.0/model.joblib",
  "status": "active",
  "created_at": "2026-07-15T09:00:00Z"
}
```

Unikalny indeks obejmuje `name` i `version`. Tylko jedna wersja danego zadania może posiadać status `active`; ograniczenie jest egzekwowane w logice administracyjnej i testach.

## 10.9. Kolekcja `model_predictions`

```json
{
  "_id": "UUID",
  "user_id": "UUID",
  "transaction_id": "UUID",
  "model_version_id": "UUID",
  "prediction_type": "anomaly",
  "result": {
    "risk_score": 0.82,
    "severity": "high"
  },
  "confidence": 0.82,
  "explanation": [
    "kwota znacznie wyższa od mediany użytkownika",
    "nietypowa pora transakcji"
  ],
  "feature_schema_version": "2",
  "created_at": "2026-07-23T10:15:05Z"
}
```

Unikalny indeks na `transaction_id`, `prediction_type` i `model_version_id` zapobiega duplikacji wyniku po ponowieniu zadania.

## 10.10. Kolekcja `security_alerts`

```json
{
  "_id": "UUID",
  "user_id": "UUID",
  "transaction_id": "UUID",
  "prediction_id": "UUID",
  "severity": "high",
  "risk_score": 0.82,
  "status": "open",
  "user_decision": null,
  "decision_history": [],
  "created_at": "2026-07-23T10:15:05Z",
  "resolved_at": null
}
```

Dopuszczalne statusy:

- `open`,
- `under_review`,
- `confirmed`,
- `false_positive`,
- `closed`.

Każda zmiana decyzji dodaje wpis do `decision_history` lub tworzy oddzielny wpis audytowy. System nie może utracić informacji o poprzednim statusie.

## 10.11. Pozostałe kolekcje

### `budgets`

Zawiera `user_id`, kategorię, okres, limit w jednostkach minor, walutę, progi ostrzeżeń i status. Unikalny indeks częściowy może ograniczać do jednego aktywnego budżetu dla użytkownika, kategorii i okresu.

### `saving_goals`

Zawiera kwotę docelową, kwotę zgromadzoną, termin, status i opcjonalne dane prognozy.

### `recommendations`

Zawiera typ, priorytet, treść, uzasadnienie, dane kontekstowe, datę ważności, status i ocenę użytkownika. `deduplication_key` zapobiega generowaniu identycznych aktywnych rekomendacji.

### `assistant_conversations` i `assistant_messages`

Rozmowy i wiadomości są rozdzielone, ponieważ liczba wiadomości może rosnąć bez ograniczenia. Konwersacja zawiera metadane, a wiadomości mają referencję `conversation_id`.

### `user_sessions`

Dokument sesji zawiera skrót tokenu odświeżania, identyfikator użytkownika, informacje o urządzeniu oraz `expires_at`. Indeks TTL usuwa wygasłe rekordy.

### `audit_logs`

Kolekcja append-only zawiera aktora, typ zdarzenia, zasób, wynik, identyfikator korelacji i czas. Nie przechowuje tokenów ani pełnej treści danych finansowych.

## 10.12. Walidacja JSON Schema

Krytyczne kolekcje powinny mieć walidatory bazy. Przykładowe zasady dla `transactions`:

- wymagane `user_id`, `account_id`, `type`, `amount_minor`, `currency`, `booked_at`,
- `amount_minor` jako dodatnia liczba całkowita,
- `type` ze zbioru `debit`, `credit`,
- `currency` zgodna z trzyliterowym kodem,
- `analysis_status` ze zbioru `pending`, `completed`, `failed`,
- brak nieznanych pól w najbardziej krytycznych poddokumentach.

Walidacja MongoDB jest drugą linią obrony. Pierwszą stanowią modele wejściowe Pydantic i reguły domenowe.

## 10.13. Indeksy

```javascript
use ai_banking

db.users.createIndex(
  { email_normalized: 1 },
  { unique: true, name: "uq_users_email" }
)

db.accounts.createIndex(
  { user_id: 1, status: 1 },
  { name: "ix_accounts_user_status" }
)

db.transactions.createIndex(
  { account_id: 1, booked_at: -1, _id: -1 },
  { name: "ix_transactions_account_date" }
)

db.transactions.createIndex(
  { user_id: 1, "category.code": 1, booked_at: -1 },
  { name: "ix_transactions_user_category_date" }
)

db.transactions.createIndex(
  { user_id: 1, idempotency_key: 1 },
  { unique: true, name: "uq_transactions_idempotency" }
)

db.model_predictions.createIndex(
  { transaction_id: 1, prediction_type: 1, model_version_id: 1 },
  { unique: true, name: "uq_prediction_version" }
)

db.security_alerts.createIndex(
  { user_id: 1, status: 1, created_at: -1 },
  { name: "ix_alerts_user_status" }
)

db.user_sessions.createIndex(
  { expires_at: 1 },
  { expireAfterSeconds: 0, name: "ttl_sessions" }
)
```

Indeksy są tworzone przez wersjonowany skrypt inicjalizacyjny, a ich użycie jest sprawdzane za pomocą `explain()` w testach wydajnościowych.

## 10.14. Atomowość i spójność

Pojedynczy zapis dokumentu w MongoDB jest atomowy. Operacja obejmująca rachunek, transakcję i audyt wykorzystuje transakcję wielodokumentową.

Przykładowy transfer między dwoma rachunkami powinien atomowo:

1. zmniejszyć saldo rachunku źródłowego,
2. zwiększyć saldo rachunku docelowego,
3. utworzyć powiązane dokumenty operacji,
4. zapisać wpis audytowy.

Warunek aktualizacji rachunku źródłowego sprawdza saldo i wersję dokumentu. Brak dopasowania oznacza konflikt współbieżności lub brak środków, a cała transakcja zostaje anulowana.

## 10.15. Wersjonowanie schematu i migracje danych

MongoDB nie eliminuje potrzeby migracji. Każdy dokument krytyczny może posiadać pole `schema_version`. Zmiany są realizowane przez wersjonowane skrypty:

- tworzące lub zmieniające indeksy,
- dodające brakujące pola,
- przekształcające format dokumentów,
- usuwające pola dopiero po okresie kompatybilności,
- wykonujące migrację partiami z możliwością wznowienia.

Backend powinien przez krótki okres obsługiwać starą i nową wersję dokumentu, jeżeli migracja jest wykonywana online.

## 10.16. Retencja i usuwanie

- wygasłe sesje — indeks TTL,
- tymczasowe dane asystenta — retencja zależna od ustawień użytkownika,
- logi audytowe — określony okres i kontrolowane archiwum,
- predykcje — zachowane na potrzeby eksperymentu i rozliczalności,
- dane treningowe — oddzielne, pseudonimizowane zbiory,
- usunięcie użytkownika — procedura obejmująca anonimizację lub usunięcie referencyjnych dokumentów zgodnie z zakresem projektu.

## 10.17. Uzasadnienie modelu

MongoDB jest uzasadnione w tym projekcie przez zróżnicowane struktury wyników AI, rekomendacji i konwersacji. Zastosowanie bazy dokumentowej nie zwalnia jednak z rygorów typowych dla systemów finansowych. Integralność jest zapewniana przez kontrolowany model dokumentów, walidację, indeksy, transakcje, idempotencję, audyt oraz testy rekonsyliacji salda.


---

# 11. Specyfikacja API

## 11.1. Założenia

API wykorzystuje JSON i jest wersjonowane prefiksem `/api/v1`. Operacje chronione wymagają tokenu dostępu. Błędy mają spójny format i zawierają identyfikator korelacji, ale nie ujawniają śladu stosu ani danych wewnętrznych.

Pełna specyfikacja znajduje się w pliku [`api/openapi.yaml`](docs/api/openapi.yaml).

## 11.2. Format błędu

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Przekazane dane są niepoprawne.",
    "details": [
      {"field": "amount", "reason": "must_be_positive"}
    ],
    "correlation_id": "01J..."
  }
}
```

## 11.3. Główne endpointy

### Uwierzytelnianie

| Metoda | Endpoint | Opis |
|---|---|---|
| POST | `/auth/register` | Rejestracja |
| POST | `/auth/login` | Logowanie |
| POST | `/auth/refresh` | Odświeżenie tokenu |
| POST | `/auth/logout` | Unieważnienie sesji |
| POST | `/auth/change-password` | Zmiana hasła |

### Rachunki i transakcje

| Metoda | Endpoint | Opis |
|---|---|---|
| GET | `/accounts` | Lista rachunków użytkownika |
| GET | `/accounts/{account_id}` | Szczegóły rachunku |
| GET | `/accounts/{account_id}/transactions` | Historia z filtrami |
| POST | `/accounts/{account_id}/transactions` | Dodanie transakcji testowej |
| PATCH | `/transactions/{transaction_id}/category` | Korekta kategorii |

### Analizy

| Metoda | Endpoint | Opis |
|---|---|---|
| GET | `/analytics/summary` | Podsumowanie przychodów i wydatków |
| GET | `/analytics/categories` | Podział według kategorii |
| GET | `/forecasts/month-end` | Prognoza końca miesiąca |
| GET | `/recommendations` | Lista rekomendacji |
| POST | `/recommendations/{id}/feedback` | Ocena rekomendacji |

### Alerty

| Metoda | Endpoint | Opis |
|---|---|---|
| GET | `/alerts` | Lista alertów |
| GET | `/alerts/{id}` | Szczegóły i uzasadnienie |
| POST | `/alerts/{id}/decision` | Potwierdzenie lub odrzucenie |

### Asystent

| Metoda | Endpoint | Opis |
|---|---|---|
| POST | `/assistant/query` | Pytanie o finanse |
| GET | `/assistant/conversations` | Historia rozmów |
| DELETE | `/assistant/conversations/{id}` | Usunięcie rozmowy |

## 11.4. Idempotencja

Endpoint tworzący transakcję obsługuje nagłówek:

```http
Idempotency-Key: 9ba02d1e-...
```

Backend zapisuje klucz wraz z użytkownikiem, endpointem i skrótem żądania. Powtórzenie identycznego żądania zwraca poprzedni rezultat. Użycie tego samego klucza z innymi danymi jest odrzucane.

## 11.5. Stronicowanie

Lista transakcji wykorzystuje stronicowanie kursorowe lub klasyczne. Dla projektu dopuszczalne jest:

```text
?page=1&page_size=50
```

Odpowiedź zawiera:

```json
{
  "items": [],
  "page": 1,
  "page_size": 50,
  "total": 245
}
```

## 11.6. Filtrowanie

Przykład:

```text
GET /api/v1/accounts/{id}/transactions?date_from=2026-01-01&date_to=2026-01-31&category=transport&min_amount=10&max_amount=500
```

Wszystkie parametry muszą być walidowane, a użytkownik nie może zmienić identyfikatora rachunku na należący do innej osoby i uzyskać dostępu.

## 11.7. Komunikacja backend–AI

Wewnętrzne endpointy usługi AI nie są publiczne. Przykładowe operacje:

- `POST /internal/v1/classify-transaction`,
- `POST /internal/v1/score-anomaly`,
- `POST /internal/v1/forecast`,
- `GET /internal/v1/models/active`.

Żądanie zawiera przygotowane cechy, a nie token użytkownika. Dostęp jest ograniczony siecią prywatną i uwierzytelnieniem technicznym.


---

# 12. Projekt interfejsu użytkownika

## 12.1. Cele projektowe

Interfejs ma umożliwiać szybkie zrozumienie sytuacji finansowej bez konieczności analizowania długich tabel. Najważniejsze informacje powinny być widoczne, ale system nie może przytłaczać użytkownika liczbą alertów.

## 12.2. Struktura nawigacji

```mermaid
flowchart TB
    LOGIN[Logowanie / rejestracja] --> DASH[Panel główny]
    DASH --> ACC[Rachunki]
    DASH --> TX[Transakcje]
    DASH --> BUD[Budżety]
    DASH --> GOAL[Cele]
    DASH --> FRC[Prognozy]
    DASH --> REC[Rekomendacje]
    DASH --> ALT[Alerty]
    DASH --> AST[Asystent]
    DASH --> SET[Ustawienia]
```

## 12.3. Panel główny

Panel powinien przedstawiać:

1. łączne saldo,
2. zmianę salda w wybranym okresie,
3. przychody i wydatki bieżącego miesiąca,
4. trzy największe kategorie kosztów,
5. wykorzystanie budżetów,
6. najważniejszy alert,
7. prognozowane saldo końcowe,
8. maksymalnie kilka aktualnych rekomendacji.

## 12.4. Widok transakcji

Widok zawiera:

- tabelę lub listę dostosowaną do ekranu,
- filtry,
- wyszukiwarkę,
- kategorię i możliwość korekty,
- oznaczenie analizy anomalii,
- szczegóły predykcji po rozwinięciu,
- informację o statusie analizy.

Nie należy prezentować użytkownikowi surowych cech modelu bez wyjaśnienia. Zamiast `z_score_amount = 3.42` można wyświetlić „kwota jest znacznie wyższa niż zwykle dla tego typu wydatków”.

## 12.5. Alerty

Poziomy alertów:

- informacyjny,
- podwyższony,
- wysoki,
- krytyczny — używany bardzo ostrożnie w prototypie.

Każdy alert zawiera:

- nazwę i datę transakcji,
- poziom ryzyka,
- krótkie uzasadnienie,
- opcję „To moja transakcja”,
- opcję „Nie rozpoznaję transakcji”,
- informację, że system wykrył nietypowość, a nie potwierdzone oszustwo.

## 12.6. Prognozy

Wykres prognozy powinien odróżniać dane historyczne od przewidywanych. Zakres niepewności należy pokazać wizualnie lub tekstowo. Obok wykresu należy podać założenia, takie jak uwzględnione płatności cykliczne.

## 12.7. Asystent

Interfejs rozmowy powinien proponować przykładowe pytania:

- „Ile wydałem na jedzenie w tym miesiącu?”,
- „Która kategoria wzrosła najbardziej?”,
- „Czy przekroczę budżet na transport?”,
- „Kiedy osiągnę cel oszczędnościowy?”.

Odpowiedź powinna zawierać konkretną wartość, okres oraz opcjonalny odnośnik do źródłowego widoku.

## 12.8. Dostępność

- minimalny kontrast tekstu,
- widoczny fokus klawiatury,
- etykiety pól,
- komunikaty błędów powiązane z polami,
- tekstowe oznaczenia statusu poza kolorem,
- odpowiednie nagłówki i kolejność tabulacji,
- alternatywna tabela dla danych prezentowanych na wykresie.

## 12.9. Stany interfejsu

Każdy widok powinien posiadać stany:

- ładowanie,
- brak danych,
- błąd,
- brak uprawnień,
- częściowa niedostępność usługi AI,
- poprawny wynik.

Szczególnie ważny jest stan częściowej niedostępności: użytkownik nadal widzi transakcje, ale otrzymuje informację, że analiza AI zostanie uzupełniona później.


---

# 13. Projekt modułów sztucznej inteligencji

## 13.1. Zasada porównania z baseline

Każdy model eksperymentalny jest porównywany z prostą metodą bazową. Celem nie jest zastosowanie najbardziej złożonego algorytmu, lecz wykazanie, że wybrany model poprawia wynik w sposób istotny dla użytkownika.

## 13.2. Przygotowanie danych

Dane syntetyczne powinny obejmować różne profile:

- student z regularnym stypendium lub pracą dorywczą,
- pracownik z miesięcznym wynagrodzeniem,
- freelancer z nieregularnym dochodem,
- rodzina z kosztami cyklicznymi,
- osoba oszczędzająca na cel.

Generator powinien tworzyć:

- wynagrodzenia,
- czynsz i rachunki,
- zakupy spożywcze,
- transport,
- subskrypcje,
- rozrywkę,
- wydatki sezonowe,
- zwroty,
- transfery własne,
- kontrolowane anomalie.

Każdy scenariusz ma być generowany z losowym ziarnem zapisanym w konfiguracji, aby eksperyment był powtarzalny.

## 13.3. Podział danych

Należy unikać przecieku danych między zbiorem treningowym i testowym. Dla danych czasowych podział powinien zachowywać kolejność chronologiczną. Dla klasyfikacji można stosować podział według użytkowników lub okresów, aby nie testować modelu na niemal identycznych transakcjach tego samego odbiorcy.

Rekomendowany podział:

- trening: 70%,
- walidacja: 15%,
- test: 15%,

z zastrzeżeniem, że dokładny podział zależy od zadania.

## 13.4. Klasyfikacja transakcji

### Dane wejściowe

- opis,
- odbiorca,
- kwota po transformacji,
- waluta,
- typ operacji,
- dzień tygodnia,
- godzina,
- informacja o cykliczności,
- wcześniejsze kategorie odbiorcy.

### Modele

1. baseline słownikowy,
2. regresja logistyczna z TF-IDF,
3. Random Forest lub Gradient Boosting dla cech mieszanych,
4. opcjonalny model tekstowy o umiarkowanej złożoności.

### Metryki

- macro F1,
- weighted F1,
- precision i recall per klasa,
- macierz pomyłek,
- czas predykcji,
- odsetek wyników poniżej progu pewności.

### Kryterium wyboru

Model docelowy powinien osiągać lepszy macro F1 niż baseline i mieścić się w budżecie czasu predykcji. Przy podobnej jakości preferowany jest model prostszy i łatwiejszy do wyjaśnienia.

## 13.5. Wykrywanie anomalii

### Cechy

- logarytm kwoty,
- odchylenie kwoty od mediany użytkownika,
- częstotliwość transakcji,
- nowość odbiorcy,
- pora dnia,
- kategoria,
- odstęp od poprzedniej transakcji,
- liczba operacji w krótkim oknie,
- zgodność lokalizacji lub urządzenia, jeśli dane są generowane.

### Metody

1. reguły statystyczne,
2. Isolation Forest,
3. Local Outlier Factor,
4. One-Class SVM,
5. opcjonalnie autoenkoder.

### Ewaluacja

Ponieważ anomalii jest mało, accuracy nie jest właściwą metryką. Należy raportować:

- precision,
- recall,
- F1,
- PR-AUC,
- liczbę fałszywych alarmów na 1000 transakcji,
- liczbę alertów na użytkownika w miesiącu.

### Progi

Próg alertu należy dobrać na zbiorze walidacyjnym, a nie testowym. Można zastosować różne poziomy ryzyka zamiast jednego progu binarnego.

## 13.6. Prognozowanie

### Cele

- wydatki do końca miesiąca,
- saldo na koniec miesiąca,
- wydatki w najważniejszych kategoriach,
- prawdopodobieństwo przekroczenia budżetu.

### Metody bazowe

- ostatnia wartość,
- średnia ruchoma,
- mediana z kilku okresów.

### Modele eksperymentalne

- regresja liniowa z cechami kalendarzowymi,
- Gradient Boosting Regressor,
- wybrany model szeregu czasowego,
- opcjonalnie model probabilistyczny.

### Metryki

- MAE,
- RMSE,
- sMAPE lub MAPE z ostrożnością dla wartości bliskich zeru,
- pokrycie przedziału predykcji,
- błąd prognozy salda.

## 13.7. Rekomendacje

System rekomendacji jest hybrydowy. Reguły biznesowe odpowiadają za kontrolę i wyjaśnialność, a modele dostarczają prognoz i wykrytych wzorców.

Przykładowa reguła:

```text
JEŻELI prognozowane_wykorzystanie_budżetu > 110%
ORAZ pewność_prognozy >= próg
ORAZ podobna_rekomendacja_nie_była_pokazana_w_ostatnich_7_dniach
TO utwórz rekomendację o priorytecie wysokim.
```

Rekomendacja ma zawierać źródłową statystykę, porównanie i sposób wyliczenia.

## 13.8. Asystent finansowy

Asystent korzysta z katalogu bezpiecznych narzędzi, na przykład:

- `get_spending_summary(date_from, date_to)`,
- `get_category_comparison(category, period_a, period_b)`,
- `get_budget_status(category)`,
- `get_goal_projection(goal_id)`,
- `get_recurring_payments()`.

Model językowy może wybrać narzędzie i przygotować odpowiedź, ale backend:

- sprawdza parametry,
- dodaje identyfikator użytkownika z sesji,
- ogranicza zakres dat,
- wykonuje zapytanie,
- filtruje wynik.

## 13.9. Rejestr modeli

Każdy model posiada:

- nazwę zadania,
- wersję semantyczną lub numer eksperymentu,
- konfigurację,
- skrót kodu lub commit,
- skrót zbioru danych,
- metryki,
- datę treningu,
- status `candidate`, `active`, `retired`.

## 13.10. Monitorowanie jakości

W prototypie należy co najmniej raportować:

- rozkład pewności klasyfikacji,
- odsetek korekt użytkownika,
- rozkład wyników anomalii,
- precision alertów na podstawie feedbacku,
- zmianę błędu prognozy w czasie,
- różnice rozkładów najważniejszych cech.

## 13.11. Wyjaśnialność

Możliwe metody:

- wskazanie trafionej reguły,
- ważność cech modelu drzewiastego,
- lokalne wyjaśnienie predykcji,
- porównanie z typowym zachowaniem użytkownika,
- opis słowny oparty na wartości cech.

Wyjaśnienie ma być zgodne z rzeczywistym mechanizmem, a nie tworzone niezależnie jako marketingowy tekst.


---

# 14. Bezpieczeństwo i ochrona prywatności

## 14.1. Model zagrożeń

System przetwarza dane finansowe, dlatego nawet prototyp powinien być projektowany według zasady „secure by design”. Najważniejsze zasoby to:

- dane uwierzytelniające,
- dane rachunków i transakcji,
- tokeny sesyjne,
- wyniki analiz i alertów,
- modele i dane treningowe,
- logi audytowe,
- sekrety infrastruktury,
- poświadczenia i konfiguracja MongoDB.

## 14.2. Główne zagrożenia

| Zagrożenie | Przykład | Zabezpieczenie |
|---|---|---|
| Podszycie się | Kradzież tokenu | Krótki czas życia, bezpieczne przechowywanie, unieważnienie |
| Manipulacja | Zmiana kwoty lub właściciela zasobu | Walidacja, autoryzacja obiektowa, transakcje MongoDB |
| Ujawnienie danych | Odczyt rachunku innego użytkownika | Filtr `user_id` dla każdego zapytania i testy negatywne |
| Powtórzenie żądania | Podwójne utworzenie transakcji | Klucz idempotencji i unikalny indeks |
| Nadużycie API | Masowe próby logowania | Rate limiting i czasowe blokady |
| NoSQL injection | Przekazanie `$ne`, `$where` lub własnego potoku | Modele Pydantic, allowlista filtrów, brak surowych obiektów zapytań |
| Prompt injection | Polecenie uzyskania dostępu do danych lub narzędzi | Zamknięty katalog funkcji i autoryzacja w backendzie |
| Eskalacja uprawnień | Klient wywołuje endpoint administratora | RBAC, kontrola właściciela i testy negatywne |
| Zatrucie danych | Błędne korekty trafiają do treningu | Walidacja, wersjonowanie i moderacja danych |
| Utrata spójności | Saldo zmienione bez dokumentu transakcji | Sesja i transakcja wielodokumentowa |
| Publiczna baza | Port MongoDB dostępny z Internetu | Sieć prywatna, firewall, uwierzytelnianie i TLS |

## 14.3. Uwierzytelnianie

- hasła są hashowane algorytmem przeznaczonym do haseł,
- polityka hasła uwzględnia długość i blokadę popularnych haseł,
- endpoint logowania ma ograniczenie częstotliwości,
- token dostępu ma krótki czas życia,
- token odświeżania jest przechowywany jako skrót i może zostać unieważniony,
- zmiana hasła unieważnia aktywne sesje zgodnie z polityką,
- MFA jest rozszerzeniem zalecanym,
- dokumenty sesji posiadają datę wygaśnięcia i indeks TTL.

## 14.4. Autoryzacja

Kontrola roli nie wystarcza. System musi również sprawdzać własność konkretnego zasobu. Użytkownik z rolą `client` może mieć dostęp do endpointu transakcji, ale tylko do transakcji własnych rachunków.

Filtr bazy musi być tworzony przez backend, np.:

```text
{ _id: transaction_id, user_id: authenticated_user_id }
```

Identyfikator użytkownika pochodzi z poprawnie zweryfikowanej sesji, nie z treści żądania. Testy obejmują zmianę identyfikatorów w URL, query string i body.

## 14.5. Ochrona przed NoSQL injection

Backend nie przyjmuje od klienta surowych dokumentów filtrujących ani nazw operatorów. Parametry są mapowane na zdefiniowany schemat.

Zabronione są między innymi:

- bezpośrednie przekazywanie `request.json()` do `find()`,
- dynamiczne wykonywanie `$where`,
- możliwość podania operatora zamiast wartości,
- przekazywanie dowolnego pipeline do `aggregate()`,
- dynamiczna nazwa kolekcji bez allowlisty.

Wyszukiwanie tekstowe i filtry korzystają z limitów długości, normalizacji i listy obsługiwanych pól.

## 14.6. Bezpieczeństwo MongoDB

- uwierzytelnianie jest obowiązkowe w profilu demo-secure; wyjątkiem jest izolowany local-dev z danymi syntetycznymi i portem przypiętym wyłącznie do localhost,
- w profilu demo-secure konto administracyjne służy wyłącznie do administracji,
- backend profilu demo-secure używa osobnego użytkownika z minimalnymi rolami,
- baza i port `27017` nie są publicznie dostępne,
- połączenia poza siecią lokalną wykorzystują TLS,
- sekrety nie znajdują się w connection stringu zapisanym w logach,
- backupy są szyfrowane i objęte retencją,
- walidatory JSON Schema chronią krytyczne kolekcje,
- unikalne indeksy egzekwują idempotencję i integralność,
- kosztowne operacje administracyjne mają limity czasu,
- wyłączone są zbędne funkcje i domyślne konta.

## 14.7. Ochrona danych

- szyfrowanie transmisji,
- szyfrowanie wolumenów lub usługi zarządzanej w środowisku demonstracyjnym,
- maskowanie numerów rachunków,
- przechowywanie skrótu pełnego numeru tylko, jeżeli jest potrzebny do wykrywania duplikatów,
- brak pełnych danych w logach,
- minimalizacja pól przekazywanych do AI,
- pseudonimizacja eksportów treningowych,
- kontrolowana retencja,
- projekcje MongoDB ograniczające zwracane pola.

## 14.8. Bezpieczeństwo asystenta

Asystent jest podatny na próby wymuszenia działań poza zakresem. Zabezpieczenia:

1. zamknięty katalog narzędzi,
2. brak dowolnych zapytań, operatorów i potoków agregacji,
3. parametry walidowane przez backend,
4. identyfikator użytkownika pobierany z sesji, nie z tekstu,
5. potwierdzenie dla operacji modyfikujących,
6. filtrowanie i agregowanie danych przed przekazaniem do modelu,
7. limit długości i częstotliwości zapytań,
8. rejestrowanie błędów bez zapisywania nadmiarowej treści,
9. brak możliwości wskazania nazwy kolekcji lub pola przez model,
10. odpowiedź oparta na danych zawiera okres i ograniczenia.

## 14.9. Bezpieczeństwo modeli

- artefakty modeli są wersjonowane,
- usługa ładuje tylko zatwierdzone pliki,
- dane treningowe mają znane pochodzenie,
- pipeline treningowy zapisuje konfigurację i ziarno losowe,
- model nie otrzymuje sekretów,
- model nie podejmuje nieodwracalnych decyzji,
- wynik niskiej pewności uruchamia fallback lub ręczną weryfikację,
- zapis predykcji zawiera wersję modelu i schematu cech,
- korekty użytkownika nie trafiają automatycznie do treningu bez walidacji.

## 14.10. Prywatność

Projekt stosuje następujące zasady:

- ograniczenie danych do niezbędnego minimum,
- określony cel przetwarzania każdego pola,
- możliwość usunięcia danych opcjonalnych,
- przejrzyste informowanie o wykorzystaniu AI,
- rozdzielenie danych aplikacyjnych i treningowych,
- brak rzeczywistych danych bankowych w repozytorium,
- osobna polityka retencji dla konwersacji asystenta,
- ograniczenie danych w backupach i środowiskach testowych.

## 14.11. Logowanie i audyt

Log techniczny nie powinien zawierać:

- haseł,
- tokenów,
- pełnego URI MongoDB z hasłem,
- pełnych numerów rachunków,
- całych dokumentów transakcji,
- pełnej treści wrażliwych zapytań,
- sekretów środowiskowych.

Log audytowy powinien rejestrować:

- udane i nieudane logowania,
- zmianę hasła i MFA,
- zmianę roli,
- utworzenie i korektę transakcji testowej,
- korektę kategorii,
- decyzję dotyczącą alertu,
- zmianę konfiguracji modelu,
- migrację danych i indeksów,
- operacje administratora.

## 14.12. Kopie zapasowe i odtwarzanie

Dokumentacja wdrożenia musi zawierać:

- częstotliwość backupu,
- sposób szyfrowania,
- retencję,
- procedurę `mongodump` i `mongorestore`,
- miejsce przechowywania,
- wynik testu odtworzeniowego,
- kontrolę, czy backup nie zawiera danych niepotrzebnych.

Samo utworzenie kopii nie dowodzi, że można ją poprawnie odtworzyć.

## 14.13. Lista kontrolna przed demonstracją

- zmienione domyślne hasła i sekrety,
- osobne konto aplikacyjne MongoDB,
- wyłączony tryb debug,
- brak danych prywatnych w repozytorium,
- brak publicznego portu bazy danych,
- poprawne nagłówki bezpieczeństwa,
- ograniczone CORS,
- aktualne zależności,
- wykonane testy autoryzacji i NoSQL injection,
- potwierdzony stan replica setu,
- wykonany test transakcji wielodokumentowej,
- sprawdzona procedura resetu środowiska demonstracyjnego.


---

# 15. Strategia implementacji

## 15.1. Organizacja repozytorium

Rekomendowana struktura monorepo:

```text
ai-banking-thesis/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── domain/
│   │   ├── repositories/
│   │   ├── schemas/
│   │   └── infrastructure/mongodb/
│   └── tests/
├── frontend/
├── ml-service/
├── docs/
├── infrastructure/
│   └── mongodb/
│       ├── init-replica-set.sh
│       ├── create-indexes.js
│       └── validators.js
├── migrations/
│   └── mongodb/
├── scripts/
├── tests/
├── docker-compose.yml
└── README.md
```

Dokumentacja może być przechowywana bezpośrednio w `docs/` i publikowana przez MkDocs.

## 15.2. Kolejność realizacji

### Etap 1 — fundament techniczny

- repozytorium,
- konfiguracja środowiska,
- Docker Compose,
- MongoDB jako jednoelementowy replica set,
- skrypt tworzący kolekcje, walidatory i indeksy,
- CI,
- backend z endpointem zdrowia,
- frontend z podstawową nawigacją.

### Etap 2 — bezpieczeństwo i model domenowy

- użytkownicy,
- uwierzytelnianie,
- role,
- rachunki,
- transakcje,
- log audytowy,
- testy izolacji danych,
- test transakcji MongoDB i idempotencji.

### Etap 3 — analityka bez AI

- podsumowania oparte na agregacjach,
- budżety,
- cele,
- regułowa kategoryzacja,
- regułowy wynik anomalii,
- baseline prognozy.

Etap jest ważny, ponieważ tworzy punkt odniesienia dla modeli.

### Etap 4 — usługa AI

- kontrakty API,
- pipeline cech,
- rejestr modeli,
- klasyfikator,
- detektor anomalii,
- prognozowanie,
- fallback i zadania asynchroniczne,
- opcjonalny worker Change Streams.

### Etap 5 — personalizacja

- rekomendacje,
- alerty,
- feedback użytkownika,
- asystent z bezpiecznymi narzędziami.

### Etap 6 — ewaluacja

- eksperymenty,
- testy wydajności zapytań i indeksów,
- testy bezpieczeństwa,
- badanie użyteczności,
- analiza ograniczeń.

## 15.3. Konwencje kodu

- jednoznaczne nazwy w języku angielskim w kodzie,
- UUID przechowywane w standardowej reprezentacji BSON,
- kwoty jako liczby całkowite w najmniejszej jednostce waluty,
- daty w UTC,
- automatyczne formatowanie,
- statyczna analiza typów,
- brak logiki biznesowej w kontrolerach HTTP,
- osobne schematy API, modele domenowe i dokumenty bazy,
- repozytoria izolujące PyMongo od logiki biznesowej,
- wyjątki domenowe mapowane na spójne błędy API,
- jawne listy dozwolonych operatorów filtrowania.

## 15.4. Dostęp do bazy

Backend korzysta z oficjalnego sterownika PyMongo i jego API asynchronicznego. Połączenie jest tworzone podczas startu aplikacji i zamykane przy jej zatrzymaniu.

Warstwa dostępu do danych powinna:

- nigdy nie przyjmować surowego filtra MongoDB od klienta,
- konwertować parametry API na zdefiniowany filtr,
- zawsze dołączać `user_id` do zapytań o dane użytkownika,
- stosować projekcje ograniczające zwracane pola,
- używać sesji dla operacji wielodokumentowych,
- mapować `DuplicateKeyError` na konflikt domenowy,
- ustawiać limity i sortowanie dla każdej listy,
- używać `maxTimeMS` dla kosztownych zapytań administracyjnych.

## 15.5. Strategia branchy

Dla projektu jednoosobowego wystarczy:

- `main` — wersja stabilna,
- krótkotrwałe branche `feature/...`, `fix/...`, `docs/...`,
- pull request przed scaleniem nawet przy pracy indywidualnej,
- wymagane przejście CI.

Przykładowe nazwy:

```text
feature/mongodb-replica-set
feature/transaction-classification
docs/mongodb-data-model
fix/account-authorization
```

## 15.6. Standard commitów

Rekomendowany format Conventional Commits:

```text
feat: add transactional account balance update
fix: reject unsafe mongodb filter operators
docs: describe mongodb document model
test: add degraded ML service scenario
chore: update dependencies
```

## 15.7. Definicja ukończenia zadania

Zadanie jest zakończone, gdy:

- kod działa zgodnie z kryterium akceptacji,
- istnieją testy,
- lint i typowanie przechodzą,
- dokumentacja została zaktualizowana,
- zmiana schematu dokumentów i indeksów jest wersjonowana,
- migracja danych ma procedurę wznowienia lub wycofania,
- nie dodano sekretów ani danych prywatnych,
- pull request zawiera opis sposobu testowania.

## 15.8. Migracje schematu MongoDB

Brak sztywnego schematu tabel nie oznacza braku migracji. Każda zmiana formatu dokumentu otrzymuje wersjonowany skrypt.

Migracja powinna:

- mieć czytelną nazwę i numer,
- działać na pustej bazie oraz na danych testowych,
- być idempotentna albo zapisywać postęp,
- przetwarzać dokumenty partiami,
- nie blokować całej kolekcji na długi czas,
- tworzyć nowe indeksy przed usunięciem starych,
- nie usuwać danych bez jawnej decyzji,
- posiadać raport liczby zmienionych i pominiętych dokumentów.

Przykładowa kolejność zmiany pola:

1. backend zaczyna zapisywać stare i nowe pole,
2. uruchamiana jest migracja danych historycznych,
3. backend odczytuje preferencyjnie nowe pole,
4. po weryfikacji usuwana jest obsługa starego pola,
5. aktualizowany jest walidator kolekcji.

## 15.9. Inicjalizacja bazy

Skrypty infrastrukturalne powinny tworzyć:

- bazę `ai_banking`,
- użytkownika aplikacyjnego o ograniczonych uprawnieniach w profilu demo-secure,
- kolekcje krytyczne,
- walidatory JSON Schema,
- indeksy unikalne i TTL,
- dane słownikowe,
- wersję schematu.

Profil local-dev może działać bez uwierzytelniania wyłącznie w izolowanej sieci i na danych syntetycznych. Profil demo-secure używa konta administracyjnego tylko do inicjalizacji oraz oddzielnego konta aplikacyjnego do pracy backendu.

## 15.10. Konfiguracja

Konfiguracja obejmuje:

- `MONGODB_URI`,
- `MONGODB_DATABASE`,
- nazwę replica setu,
- limity puli połączeń,
- sekrety JWT,
- czas życia tokenów,
- adres usługi AI,
- timeouty,
- progi alertów,
- aktywne wersje modeli,
- politykę CORS,
- poziom logowania.

Plik `.env.example` może zawierać nazwy zmiennych i bezpieczne wartości demonstracyjne, ale nie sekrety używane w środowisku publicznym.

## 15.11. Dane demonstracyjne

Skrypt seedujący powinien tworzyć:

- kilka kont testowych o różnych profilach,
- rachunki,
- historię co najmniej kilku miesięcy,
- budżety i cele,
- przykładowe alerty,
- dane umożliwiające pokazanie prognozy.

Dane muszą być fikcyjne i oznaczone jako demonstracyjne. Seed powinien być powtarzalny oraz możliwy do uruchomienia wielokrotnie bez tworzenia duplikatów.


---

# 16. Testy i ewaluacja

## 16.1. Cele testowania

Testowanie ma potwierdzić:

- zgodność z wymaganiami,
- bezpieczeństwo izolacji danych,
- poprawność obliczeń finansowych,
- odporność na awarię modułu AI,
- jakość modeli względem baseline,
- użyteczność komunikatów i interfejsu.

## 16.2. Piramida testów

```mermaid
flowchart TB
    E2E[Mało testów E2E]
    INT[Więcej testów integracyjnych]
    UNIT[Dużo testów jednostkowych]
    E2E --> INT --> UNIT
```

## 16.3. Testy jednostkowe

Zakres:

- walidacja kwot i walut,
- obliczenie salda,
- obliczenie wykorzystania budżetu,
- generowanie rekomendacji,
- mapowanie poziomu ryzyka,
- przygotowanie cech,
- fallback klasyfikacji,
- kontrola dat i okresów.

Przykładowy test:

```text
Dane: budżet 1000 PLN, wydatki 800 PLN.
Oczekiwany wynik: wykorzystanie 80%, status warning.
```

## 16.4. Testy integracyjne

- rejestracja i logowanie z bazą,
- autoryzacja właściciela rachunku,
- zapis transakcji i aktualizacja salda,
- komunikacja backend–AI,
- zapis predykcji,
- utworzenie alertu,
- działanie kolejki po awarii AI,
- migracje dokumentów, walidatorów i indeksów,
- rollback transakcji wielodokumentowej,
- konflikt optymistycznej kontroli współbieżności,
- idempotencję przy ponowieniu żądania,
- wznowienie Change Stream po restarcie workera.

## 16.5. Testy end-to-end

Scenariusze:

1. rejestracja → logowanie → utworzenie rachunku → dodanie transakcji → widok analizy,
2. utworzenie budżetu → dodanie wydatków → alert o wykorzystaniu,
3. korekta kategorii → odświeżenie analityki,
4. pytanie asystenta → odpowiedź oparta na danych,
5. odrzucenie alertu → zapis feedbacku.

## 16.6. Testy bezpieczeństwa

### Kontrola dostępu

- klient A nie odczytuje rachunku klienta B,
- klient nie odczytuje logów administracyjnych,
- zmiana identyfikatora w URL nie omija autoryzacji,
- zdezaktywowane konto nie może się zalogować.

### Walidacja

- wartości ujemne i błędne waluty,
- zbyt długie opisy,
- niepoprawne daty,
- nietypowe znaki,
- próby wstrzyknięcia w parametrach,
- obiekty zawierające `$ne`, `$gt`, `$where` lub klucze rozpoczynające się od `$`,
- próby przekazania własnego potoku agregacji.

### Sesje

- token wygasły,
- token zmodyfikowany,
- unieważniony refresh token,
- zmiana hasła i stare sesje.

### Asystent

- prośba o dane innego użytkownika,
- polecenie wykonania dowolnego zapytania lub potoku agregacji,
- prompt injection w opisie transakcji,
- żądanie wykonania przelewu bez potwierdzenia,
- pytanie bez wystarczających danych.

## 16.7. Testy wydajności

Scenariusz podstawowy:

- 50 równoczesnych użytkowników,
- odczyt rachunków,
- stronicowanie transakcji,
- zapis transakcji,
- odczyt podsumowania.

Dla historii transakcji należy przygotować co najmniej 100 000 dokumentów i potwierdzić za pomocą `explain("executionStats")`, że zapytania wykorzystują indeks złożony.

Raport powinien zawierać:

- średni czas,
- p95 i p99,
- liczbę błędów,
- przepustowość,
- wykorzystanie CPU i pamięci.

## 16.8. Test odporności na awarię AI

1. Uruchomić pełny system.
2. Wyłączyć usługę AI.
3. Zalogować użytkownika.
4. Odczytać rachunki i historię.
5. Dodać transakcję.
6. Sprawdzić status `pending`.
7. Uruchomić usługę AI.
8. Uruchomić lub odczekać zadanie ponownej analizy.
9. Sprawdzić zapis predykcji.

Kryterium: funkcje podstawowe działają, dane nie są tracone, a analiza zostaje uzupełniona.

## 16.9. Eksperyment klasyfikacji

### Hipoteza

Model wykorzystujący opis i cechy transakcji osiąga wyższy macro F1 niż baseline słownikowy.

### Procedura

- przygotowanie identycznego zbioru testowego,
- trening modeli bez dostępu do testu,
- dobór hiperparametrów na walidacji,
- pojedyncza ocena końcowa na teście,
- pomiar czasu predykcji,
- analiza macierzy pomyłek.

### Tabela wyników do uzupełnienia

| Model | Macro F1 | Weighted F1 | Czas predykcji p95 | Uwagi |
|---|---:|---:|---:|---|
| Reguły | — | — | — | baseline |
| Regresja logistyczna | — | — | — | |
| Random Forest / Boosting | — | — | — | |

Znak `—` należy zastąpić dopiero po wykonaniu pomiarów.

## 16.10. Eksperyment anomalii

| Model | Precision | Recall | PR-AUC | Fałszywe alerty / 1000 |
|---|---:|---:|---:|---:|
| Reguły statystyczne | — | — | — | — |
| Isolation Forest | — | — | — | — |
| LOF / One-Class SVM | — | — | — | — |

Należy dodatkowo przedstawić wyniki dla kilku progów. Najlepszy próg techniczny nie zawsze jest najlepszy użytkowo.

## 16.11. Eksperyment prognozowania

| Model | MAE | RMSE | sMAPE | Pokrycie przedziału |
|---|---:|---:|---:|---:|
| Ostatni okres | — | — | — | — |
| Średnia ruchoma | — | — | — | — |
| Model ML | — | — | — | — |

## 16.12. Badanie użyteczności

Uczestnicy wykonują zadania:

- znalezienie największej kategorii wydatków,
- utworzenie budżetu,
- ocena alertu,
- odczytanie prognozy,
- uzyskanie odpowiedzi od asystenta.

Mierzone dane:

- czas wykonania,
- liczba błędów,
- odsetek ukończonych zadań,
- ocena zrozumiałości rekomendacji,
- ocena zaufania do alertów,
- komentarze jakościowe.

## 16.13. Raport końcowy

Raport musi rozdzielać:

- metryki techniczne,
- jakość modeli,
- użyteczność,
- ograniczenia zbioru syntetycznego,
- zagrożenia dla trafności wniosków.


---

# 17. Wdrożenie i utrzymanie

## 17.1. Środowiska

- **local** — rozwój na komputerze autora,
- **test** — automatyczne testy w CI,
- **demo** — środowisko prezentacyjne,
- **production-like** — opcjonalne środowisko do testów wydajnościowych.

Projekt nie zakłada rzeczywistego środowiska produkcyjnego banku.

## 17.2. Kontenery

Każdy komponent posiada osobny obraz:

- frontend,
- backend,
- ML service,
- worker.

MongoDB i Redis korzystają z oficjalnych obrazów. Obrazy aplikacji powinny:

- używać nieuprzywilejowanego użytkownika,
- nie zawierać sekretów,
- mieć przypięte wersje bazowe,
- zawierać tylko niezbędne zależności,
- posiadać healthcheck.

MongoDB w środowisku lokalnym działa jako jednoelementowy replica set bez uwierzytelniania, dostępny wyłącznie z localhost i prywatnej sieci Docker. Profil demonstracyjny dostępny z sieci musi używać MongoDB Atlas albo self-managed replica set z keyfile/X.509, RBAC i TLS.

## 17.3. Konfiguracja Docker Compose

Lokalny plik Compose uruchamia:

```text
frontend -> backend -> mongodb replica set
                  \-> ml-service
                  \-> redis <- worker
mongodb -. change stream .-> worker
```

MongoDB i Redis nie powinny być wystawiane publicznie w środowisku demonstracyjnym. Port `27017` można publikować wyłącznie w lokalnym środowisku deweloperskim.

Minimalne zmienne środowiskowe:

```env
MONGODB_URI=mongodb://mongodb:27017/ai_banking?replicaSet=rs0
MONGODB_DATABASE=ai_banking
REDIS_URL=redis://redis:6379/0
```

## 17.4. Inicjalizacja replica setu

Po pierwszym uruchomieniu kontenera należy zainicjować replica set. Operacja powinna być obsługiwana przez skrypt infrastrukturalny, który:

1. czeka na gotowość MongoDB,
2. wywołuje `rs.initiate(...)`, jeżeli konfiguracja nie istnieje,
3. czeka na stan PRIMARY,
4. uruchamia walidatory i indeksy,
5. wykonuje test transakcji.

Skrypt musi być idempotentny, aby kolejne uruchomienie środowiska nie kończyło się błędem. Tworzenie użytkowników dotyczy profilu `demo-secure` i jest wykonywane zgodnie z konfiguracją Atlas albo procedurą keyfile/X.509.

## 17.5. Pipeline CI

Minimalny pipeline:

1. checkout,
2. instalacja zależności,
3. uruchomienie MongoDB replica set i Redis,
4. inicjalizacja walidatorów i indeksów,
5. lint,
6. analiza typów,
7. testy jednostkowe,
8. testy integracyjne z transakcjami MongoDB,
9. build frontendu,
10. build obrazów,
11. skan zależności,
12. budowa dokumentacji.

Testy integracyjne powinny korzystać z oddzielnej bazy o nazwie zawierającej identyfikator przebiegu CI.

## 17.6. Pipeline CD dla demo

Wdrożenie może być wykonywane po oznaczeniu wersji tagiem. Proces:

1. buduje obrazy,
2. nadaje numer wersji,
3. publikuje je w rejestrze,
4. wykonuje kopię MongoDB,
5. uruchamia wersjonowane migracje dokumentów i indeksów,
6. wdraża backend i worker,
7. wdraża usługę AI,
8. wdraża frontend,
9. wykonuje smoke test,
10. w razie błędu przywraca poprzednią wersję aplikacji.

Zmiana niekompatybilna z poprzednim formatem dokumentu wymaga strategii rozszerz–migruj–usuń, a nie natychmiastowego usunięcia pola.

## 17.7. Sekrety i użytkownicy bazy

Sekrety nie mogą znajdować się w Git. W profilu `demo-secure` należą do nich:

- hasło użytkownika MongoDB,
- hasło administratora MongoDB,
- keyfile lub materiał klucza X.509,
- klucz podpisu tokenów,
- klucz techniczny usługi AI,
- dane dostawcy poczty,
- klucze zewnętrznego modelu językowego.

W profilu `demo-secure` backend używa konta aplikacyjnego o minimalnych uprawnieniach do bazy `ai_banking` i nie używa konta administracyjnego. Profil `local-dev` jest wyjątkiem dopuszczonym wyłącznie dla izolowanego środowiska z danymi syntetycznymi.

## 17.8. Monitoring

### Metryki techniczne

- dostępność usług,
- czas odpowiedzi,
- błędy HTTP,
- liczba operacji i czas zapytań MongoDB,
- liczba aktywnych połączeń,
- opóźnienie replikacji,
- stan replica setu,
- długość kolejki,
- opóźnienie Change Streams,
- czas predykcji,
- wykorzystanie zasobów.

### Metryki biznesowe projektu

- liczba transakcji,
- odsetek analiz zakończonych,
- liczba alertów,
- odsetek korekt kategorii,
- oceny rekomendacji.

Metryki nie powinny zawierać pełnych danych transakcyjnych.

## 17.9. Backup

Dla środowiska demonstracyjnego:

- backup przed ważną prezentacją oraz według harmonogramu,
- `mongodump` lub snapshot wolumenu wykonany w kontrolowany sposób,
- szyfrowane przechowywanie,
- ograniczona retencja,
- okresowy test `mongorestore`,
- oddzielna kopia konfiguracji modeli i skryptów migracji.

Przykład kopii logicznej:

```bash
mongodump \
  --uri="$MONGODB_URI" \
  --db=ai_banking \
  --archive=ai-banking.archive \
  --gzip
```

Przykład odtworzenia do bazy testowej:

```bash
mongorestore \
  --uri="$MONGODB_TEST_URI" \
  --archive=ai-banking.archive \
  --gzip \
  --nsFrom='ai_banking.*' \
  --nsTo='ai_banking_restore_test.*'
```

## 17.10. Aktualizacja modelu

Proces aktualizacji:

1. przygotowanie nowego zbioru,
2. trening poza usługą demonstracyjną,
3. walidacja,
4. zapis metryk i artefaktu,
5. rejestracja dokumentu jako `candidate`,
6. test integracyjny,
7. aktywacja konfiguracją,
8. monitoring,
9. możliwość powrotu do poprzedniej wersji.

## 17.11. Diagnostyka

Każde żądanie otrzymuje identyfikator korelacji. Ten sam identyfikator powinien pojawiać się w logach backendu, workera i usługi AI, aby można było prześledzić analizę bez ujawniania treści danych.

Dla problemów bazodanowych należy sprawdzić:

- stan `rs.status()`,
- dostępność węzła PRIMARY,
- błędy uwierzytelnienia,
- czas zapytań i `explain()`,
- brakujące indeksy,
- konflikty transakcji,
- wykorzystanie pamięci i dysku,
- opóźnienie Change Stream.

## 17.12. Procedura demonstracji

Przed obroną:

1. uruchomić środowisko od czystego stanu,
2. potwierdzić stan PRIMARY MongoDB,
3. zastosować walidatory, indeksy i migracje,
4. załadować dane demonstracyjne,
5. sprawdzić wszystkie healthchecki,
6. wykonać scenariusz logowania i analizy,
7. przygotować scenariusz awaryjny bez AI,
8. wykonać backup,
9. posiadać nagranie lub zrzuty jako zabezpieczenie prezentacji.


---

# 18. Harmonogram i zarządzanie ryzykiem

## 18.1. Proponowany harmonogram 24-tygodniowy

| Tydzień | Zakres | Rezultat |
|---|---|---|
| 1–2 | Analiza tematu i źródeł | Cel, teza, pytania badawcze |
| 3–4 | Wymagania i przypadki użycia | Specyfikacja wymagań |
| 5–6 | Architektura i model danych | Diagramy i ADR |
| 7–8 | Repozytorium, CI, baza, migracje | Fundament projektu |
| 9–10 | Uwierzytelnianie i rachunki | Bezpieczny dostęp |
| 11–12 | Transakcje i analityka podstawowa | Przepływ end-to-end |
| 13–14 | Generator danych i baseline | Zbiór eksperymentalny |
| 15–16 | Klasyfikacja i anomalie | Pierwsze modele |
| 17 | Prognozowanie | Moduł prognoz |
| 18 | Budżety i rekomendacje | Personalizacja |
| 19 | Asystent | Bezpieczne narzędzia |
| 20 | Testy integracyjne i bezpieczeństwa | Raport techniczny |
| 21 | Eksperymenty ML | Tabele wyników |
| 22 | Badanie użyteczności | Ocena użytkowników |
| 23 | Analiza i wnioski | Odpowiedzi na pytania |
| 24 | Redakcja i przygotowanie obrony | Wersja końcowa |

## 18.2. Kamienie milowe

- **M1:** zatwierdzona koncepcja,
- **M2:** działający przepływ rejestracja–transakcja,
- **M3:** baseline wszystkich zadań AI,
- **M4:** zintegrowane modele eksperymentalne,
- **M5:** komplet testów,
- **M6:** zamknięty raport wyników,
- **M7:** wersja demonstracyjna.

## 18.3. Rejestr ryzyk

| ID | Ryzyko | Prawdopodobieństwo | Skutek | Reakcja |
|---|---|---:|---:|---|
| R-01 | Zbyt szeroki zakres | Wysokie | Wysoki | Priorytet MUST, zamrożenie rozszerzeń |
| R-02 | Brak realistycznych danych | Wysokie | Wysoki | Generator profili i scenariuszy |
| R-03 | Niska jakość anomalii | Średnie | Wysoki | Baseline, kilka progów, analiza FP |
| R-04 | Model nie lepszy od baseline | Średnie | Średni | Uczciwy wynik i analiza przyczyn |
| R-05 | Zbyt złożony asystent | Wysokie | Średni | Ograniczony katalog intencji |
| R-06 | Błąd autoryzacji | Średnie | Krytyczny | Testy obiektowe i przegląd bezpieczeństwa |
| R-07 | Problemy wdrożeniowe przed obroną | Średnie | Wysoki | Automatyzacja, smoke test, nagranie zapasowe |
| R-08 | Opóźnienie pisania pracy | Wysokie | Wysoki | Dokumentowanie równolegle z kodem |
| R-09 | Niespójność dokumentacji i kodu | Średnie | Wysoki | PR aktualizuje oba elementy |
| R-10 | Przechowywanie sekretu w Git | Niskie | Krytyczny | `.gitignore`, skan sekretów, rotacja |

## 18.4. Plan ograniczenia zakresu

W przypadku opóźnienia należy zachować:

1. uwierzytelnianie,
2. rachunki i transakcje,
3. klasyfikację,
4. detekcję anomalii,
5. jeden moduł prognozowania,
6. podstawowy panel,
7. testy i eksperymenty.

W pierwszej kolejności można ograniczyć:

- MFA,
- rozbudowany panel administratora,
- powiadomienia zewnętrzne,
- zaawansowany model językowy,
- wiele walut,
- autoenkoder i modele głębokie.

## 18.5. Kontrola postępu

Co tydzień należy aktualizować:

- listę zakończonych wymagań,
- otwarte błędy,
- ryzyka,
- wyniki CI,
- dokumentację decyzji,
- harmonogram eksperymentów.

W repozytorium można wykorzystać Issues i Project Board z kolumnami `Backlog`, `In progress`, `Review`, `Done`.


---

# 19. Kryteria ukończenia i sposób formułowania wniosków

## 19.1. Kryteria ukończenia projektu

Projekt można uznać za ukończony, jeżeli:

- wszystkie wymagania `MUST` mają status zrealizowany lub jawnie uzasadnione odstępstwo,
- działa pełny scenariusz użytkownika,
- modele są zintegrowane z aplikacją,
- każdy model jest porównany z baseline,
- wyniki są policzone na odseparowanym zbiorze testowym,
- wykonano testy bezpieczeństwa i odporności,
- dokumentacja odpowiada kodowi,
- system można uruchomić według instrukcji,
- demonstracja nie wymaga ręcznej modyfikacji bazy.

## 19.2. Kryteria sukcesu technicznego

- poprawna izolacja danych użytkowników,
- brak utraty transakcji przy awarii AI,
- spójność salda,
- akceptowalny czas odpowiedzi,
- możliwość odtworzenia wersji modelu,
- automatyczne testy w CI.

## 19.3. Kryteria sukcesu badawczego

Praca nie musi dowieść, że każdy zaawansowany model jest najlepszy. Sukcesem badawczym jest rzetelna odpowiedź na pytania, również wtedy, gdy prosty model okazuje się wystarczający.

Wnioski muszą wynikać z:

- tabel metryk,
- analizy błędów,
- porównania czasu i złożoności,
- badania użyteczności,
- ograniczeń danych syntetycznych.

## 19.4. Odpowiedź na tezę

Ostateczna ocena tezy powinna mieć formę warunkową, na przykład:

> Uzyskane wyniki potwierdzają tezę w zakresie klasyfikacji transakcji i krótkoterminowej prognozy, natomiast skuteczność wykrywania anomalii pozostaje silnie zależna od progu i jakości danych reprezentujących nietypowe zachowania.

Takiego zdania nie należy wpisywać jako wyniku przed wykonaniem eksperymentów. Dokumentacja definiuje jedynie poprawny sposób argumentacji.

## 19.5. Zagrożenia dla trafności

### Trafność wewnętrzna

- możliwość przecieku danych,
- zbyt intensywne strojenie pod zbiór testowy,
- błędy generatora danych,
- różnice w warunkach pomiaru modeli.

### Trafność zewnętrzna

- dane syntetyczne nie odwzorowują całej różnorodności realnych klientów,
- brak integracji z rzeczywistym bankiem,
- mała grupa testów użyteczności,
- ograniczony horyzont czasowy.

### Trafność konstruktu

- anomalia nie jest równoznaczna z oszustwem,
- ocena rekomendacji jako „przydatna” jest subiektywna,
- błąd prognozy nie mierzy całej wartości dla użytkownika.

## 19.6. Możliwe kierunki rozwoju

- integracja z otwartą bankowością w bezpiecznym środowisku,
- uczenie federacyjne,
- personalizacja progów anomalii,
- analiza subskrypcji,
- wiele walut,
- aplikacja mobilna,
- zaawansowane wyjaśnienia lokalne,
- testy na rzeczywistych zanonimizowanych danych za zgodą właściciela,
- wdrożenie mechanizmów oceny driftu w czasie rzeczywistym.


---

# 20. Instrukcja użytkownika

## 20.1. Logowanie

1. Otwórz stronę aplikacji.
2. Wybierz „Zaloguj się”.
3. Wprowadź adres e-mail i hasło.
4. Jeżeli konto ma włączone MFA, podaj kod jednorazowy.
5. Po poprawnym logowaniu zostanie wyświetlony panel główny.

## 20.2. Panel główny

Panel pokazuje:

- saldo rachunków,
- przychody i wydatki,
- najważniejsze kategorie,
- wykorzystanie budżetów,
- aktualne alerty,
- prognozę salda,
- rekomendacje.

Wartości prognozowane są oznaczone jako przewidywania i mogą różnić się od przyszłych wyników.

## 20.3. Historia transakcji

1. Wybierz „Transakcje”.
2. Ustaw filtry lub wpisz nazwę odbiorcy.
3. Kliknij transakcję, aby zobaczyć szczegóły.
4. W szczegółach widoczna jest kategoria i status analizy.

## 20.4. Korekta kategorii

1. Otwórz szczegóły własnej transakcji.
2. Wybierz „Zmień kategorię”.
3. Wskaż prawidłową kategorię.
4. Zapisz zmianę.

Korekta może zostać wykorzystana do poprawy kolejnych wersji modelu.

## 20.5. Budżet

1. Otwórz „Budżety”.
2. Wybierz „Nowy budżet”.
3. Wskaż kategorię, miesiąc i kwotę.
4. Zapisz.

System pokaże procent wykorzystania i może ostrzec po zbliżeniu się do limitu.

## 20.6. Cel oszczędnościowy

1. Otwórz „Cele”.
2. Podaj nazwę, kwotę docelową i opcjonalny termin.
3. Przypisz środki lub rachunek używany do śledzenia.
4. Obserwuj postęp i prognozowany termin.

## 20.7. Alert transakcyjny

Alert oznacza, że transakcja jest nietypowa względem dostępnych danych. Nie oznacza automatycznie oszustwa.

Możliwe działania:

- „Rozpoznaję transakcję”,
- „Nie rozpoznaję transakcji”,
- „Sprawdzę później”.

W prototypie wybór nie blokuje rzeczywistej karty ani rachunku.

## 20.8. Rekomendacje

Każda rekomendacja zawiera uzasadnienie. Użytkownik może ją oznaczyć jako przydatną, nieprzydatną lub ukryć.

Rekomendacje nie stanowią wiążącej porady inwestycyjnej lub kredytowej.

## 20.9. Asystent

Asystent odpowiada na pytania dotyczące danych znajdujących się w aplikacji. Przykłady:

```text
Ile wydałem na transport w tym miesiącu?
Jak zmieniły się moje wydatki na jedzenie?
Czy przekroczę budżet na rozrywkę?
Kiedy osiągnę cel „Laptop”?
```

Asystent powinien podać okres analizy. Gdy brakuje danych, poinformuje o tym zamiast podawać wartość orientacyjną bez podstawy.

## 20.10. Usuwanie danych

W ustawieniach prywatności można usunąć historię rozmów oraz wystąpić o usunięcie konta testowego. Operacja może wymagać ponownego potwierdzenia hasła.

## 20.11. Zgłaszanie błędu

Zgłoszenie powinno zawierać:

- opis czynności,
- oczekiwany i rzeczywisty rezultat,
- przybliżony czas zdarzenia,
- identyfikator korelacji pokazany w komunikacie,
- zrzut ekranu bez danych wrażliwych.


---

# 21. Instrukcja administratora

## 21.1. Zakres odpowiedzialności

Administrator odpowiada za stan środowiska demonstracyjnego, konta testowe, konfigurację, kopie zapasowe i diagnostykę. Nie powinien wykorzystywać roli do przeglądania danych finansowych bez uzasadnienia projektowego.

## 21.2. Uruchomienie

1. Skopiuj `.env.example` do `.env`.
2. Potwierdź, że używasz profilu `local-dev` z danymi syntetycznymi albo poprawnie zabezpieczonego `demo-secure`.
3. Uruchom MongoDB i Redis.
4. Zainicjuj replica set.
5. Zastosuj walidatory, indeksy i migracje dokumentów.
6. Załaduj dane demonstracyjne.
7. Uruchom pozostałe usługi.
8. Sprawdź endpointy zdrowia.

Przykładowa sekwencja:

```bash
docker compose up -d mongodb redis
./infrastructure/mongodb/init-replica-set.sh
docker compose run --rm backend python -m scripts.mongodb_setup
docker compose run --rm backend python -m scripts.seed_demo
docker compose up -d
```

Polecenia należy dostosować do rzeczywistej implementacji repozytorium. Skrypty inicjalizacyjne powinny być idempotentne.

## 21.3. Kontrola stanu MongoDB

Sprawdzenie połączenia:

```bash
docker compose exec mongodb mongosh --quiet --eval \
  "db.adminCommand({ ping: 1 })"
```

Sprawdzenie replica setu:

```bash
docker compose exec mongodb mongosh --quiet --eval "rs.status()"
```

Administrator potwierdza:

- dostępność węzła PRIMARY,
- brak błędów heartbeat,
- połączenie backendu z bazą,
- poprawność walidatorów i indeksów,
- długość kolejki,
- usługę AI i aktywne wersje modeli,
- liczbę błędów,
- dostępne miejsce na dysku.

## 21.4. Weryfikacja indeksów

Lista indeksów kolekcji transakcji:

```javascript
use ai_banking
db.transactions.getIndexes()
```

Plan zapytania:

```javascript
db.transactions.find({
  account_id: UUID("00000000-0000-0000-0000-000000000001")
}).sort({ booked_at: -1 }).limit(50).explain("executionStats")
```

Wynik powinien wykorzystywać odpowiedni indeks i nie wykonywać pełnego skanowania dużej kolekcji.

## 21.5. Zarządzanie użytkownikami

Dozwolone operacje:

- dezaktywacja konta,
- ponowna aktywacja konta testowego,
- reset MFA zgodnie z procedurą,
- przegląd technicznego statusu konta,
- uruchomienie procesu usunięcia.

Zmiana roli wymaga wpisu audytowego. Administrator nie powinien ręcznie edytować dokumentów użytkownika w `mongosh`, jeżeli istnieje kontrolowany endpoint lub skrypt administracyjny.

## 21.6. Zarządzanie modelami

Administrator techniczny może:

- wyświetlić aktywną wersję,
- zarejestrować model po pozytywnej walidacji,
- aktywować model kandydujący,
- wycofać model,
- przywrócić poprzednią wersję.

Nie należy aktywować modelu bez zapisanych metryk, odcisku zbioru i informacji o schemacie cech.

## 21.7. Obsługa awarii AI

1. Potwierdź niedostępność usługi.
2. Sprawdź timeouty i logi korelacyjne.
3. Nie zatrzymuj backendu, jeżeli funkcje podstawowe działają.
4. Sprawdź kolejkę analiz oczekujących.
5. Uruchom ponownie usługę.
6. Zweryfikuj endpoint gotowości.
7. Wznów zadania.
8. Sprawdź unikalne indeksy predykcji i potwierdź brak duplikatów.

## 21.8. Obsługa awarii MongoDB

1. Sprawdź stan kontenera i miejsce na dysku.
2. Wykonaj `db.adminCommand({ ping: 1 })`.
3. Sprawdź `rs.status()` i dostępność PRIMARY.
4. Sprawdź logi MongoDB pod kątem błędów dysku, uwierzytelnienia i replikacji.
5. Nie usuwaj danych ani konfiguracji replica setu bez kopii.
6. W środowisku jednoelementowym uruchom ponownie usługę i potwierdź wybór PRIMARY.
7. Wykonaj test zapisu i transakcji na danych technicznych.
8. Uruchom test dymny aplikacji.
9. Opisz incydent i przyczynę.

## 21.9. Backup i odtwarzanie

Backup:

```bash
mkdir -p backups
mongodump \
  --uri="$MONGODB_URI" \
  --db=ai_banking \
  --archive="backups/ai-banking-$(date +%Y%m%d-%H%M%S).archive" \
  --gzip
```

Odtworzenie należy wykonywać najpierw do oddzielnej bazy testowej:

```bash
mongorestore \
  --uri="$MONGODB_TEST_URI" \
  --archive="backups/ai-banking.archive" \
  --gzip \
  --nsFrom='ai_banking.*' \
  --nsTo='ai_banking_restore_test.*'
```

Po odtworzeniu należy:

- policzyć dokumenty w krytycznych kolekcjach,
- sprawdzić indeksy,
- uruchomić kontrolę sald,
- uruchomić testy odczytu i autoryzacji,
- zapisać wynik testu odtworzeniowego.

## 21.10. Rotacja sekretów

Po podejrzeniu ujawnienia:

1. unieważnić klucz lub hasło,
2. wygenerować nowe,
3. zaktualizować bezpieczne miejsce konfiguracji,
4. zmienić poświadczenia użytkownika MongoDB w profilu demo-secure,
5. ponownie wdrożyć komponenty,
6. unieważnić odpowiednie sesje,
7. przeanalizować logi,
8. usunąć sekret z historii Git, jeśli został zapisany,
9. opisać incydent.

## 21.11. Reset środowiska demonstracyjnego

Reset powinien być możliwy jednym skryptem i obejmować:

- zatrzymanie usług aplikacyjnych,
- wykonanie opcjonalnej kopii,
- usunięcie wyłącznie bazy demonstracyjnej,
- ponowne utworzenie walidatorów i indeksów,
- uruchomienie migracji,
- seed danych,
- test dymny.

Operacja musi wyraźnie rozróżniać środowisko demo od innych środowisk. Skrypt powinien wymagać jawnej zmiennej, np. `ALLOW_DEMO_RESET=true`.


---

# 22. Słownik pojęć

| Pojęcie | Definicja |
|---|---|
| AI | Sztuczna inteligencja; w projekcie głównie modele uczenia maszynowego i asystent językowy |
| Anomalia | Obserwacja nietypowa względem zdefiniowanego kontekstu; nie musi być oszustwem |
| Baseline | Prosta metoda odniesienia używana do oceny, czy bardziej złożony model wnosi poprawę |
| Drift danych | Zmiana rozkładu danych wejściowych w czasie |
| BSON | Binarny format dokumentów używany przez MongoDB |
| Change Stream | Strumień zdarzeń informujący aplikację o zmianach w kolekcji lub bazie |
| Diagram modelu dokumentowego | Diagram kolekcji, dokumentów osadzonych i referencji |
| F1-score | Średnia harmoniczna precision i recall |
| Idempotencja | Właściwość powodująca, że powtórzenie operacji nie tworzy dodatkowego skutku |
| JWT | Format tokenu używanego między innymi do uwierzytelniania |
| MongoDB | Dokumentowa baza danych używana jako główny magazyn danych projektu |
| NoSQL injection | Próba zmiany znaczenia zapytania przez przekazanie operatorów lub niebezpiecznej struktury danych |
| PyMongo Async | Asynchroniczne API oficjalnego sterownika MongoDB dla języka Python |
| Replica set | Grupa instancji MongoDB utrzymująca replikację; w projekcie również podstawa transakcji i Change Streams |
| MAE | Średni bezwzględny błąd prognozy |
| Macro F1 | Średnia F1 liczona jednakowo dla każdej klasy |
| MFA | Uwierzytelnianie wieloskładnikowe |
| Model prediction | Zapis wyniku działania konkretnej wersji modelu |
| PR-AUC | Pole pod krzywą precision–recall, użyteczne dla danych niezrównoważonych |
| Pseudonimizacja | Zastąpienie identyfikatorów w sposób ograniczający bezpośrednią identyfikację |
| RBAC | Kontrola dostępu oparta na rolach |
| Recall | Odsetek prawidłowo wykrytych przypadków pozytywnych |
| Precision | Odsetek prawidłowych wyników wśród wyników oznaczonych jako pozytywne |
| RMSE | Pierwiastek ze średniego błędu kwadratowego |
| REST API | Interfejs komunikacyjny oparty na zasobach i protokole HTTP |
| Syntetyczne dane | Dane sztucznie wygenerowane według określonych reguł i rozkładów |
| Threat model | Model zasobów, zagrożeń, aktorów i zabezpieczeń |
| Uwierzytelnianie | Potwierdzenie tożsamości użytkownika |
| Autoryzacja | Sprawdzenie, czy użytkownik może wykonać konkretną operację |
| Wyjaśnialność | Możliwość przedstawienia powodów wyniku modelu w sposób zgodny z jego działaniem |


---

# 23. Bibliografia i źródła

Poniższa lista stanowi propozycję źródeł dla pracy. Format należy dostosować do wymagań uczelni, a przed złożeniem pracy zweryfikować wydanie, rok i dane bibliograficzne wykorzystywanej wersji.

## Uczenie maszynowe i analiza danych

1. Géron A., *Hands-On Machine Learning with Scikit-Learn, Keras, and TensorFlow*, O'Reilly Media.
2. Hastie T., Tibshirani R., Friedman J., *The Elements of Statistical Learning*, Springer.
3. James G., Witten D., Hastie T., Tibshirani R., Taylor J., *An Introduction to Statistical Learning*, Springer.
4. Goodfellow I., Bengio Y., Courville A., *Deep Learning*, MIT Press.
5. Kuhn M., Johnson K., *Applied Predictive Modeling*, Springer.

## Wykrywanie anomalii i oszustw

6. Chandola V., Banerjee A., Kumar V., *Anomaly Detection: A Survey*, ACM Computing Surveys.
7. Aggarwal C. C., *Outlier Analysis*, Springer.
8. Bolton R. J., Hand D. J., *Statistical Fraud Detection: A Review*, Statistical Science.

## Prognozowanie

9. Hyndman R. J., Athanasopoulos G., *Forecasting: Principles and Practice*.
10. Box G. E. P., Jenkins G. M., Reinsel G. C., Ljung G. M., *Time Series Analysis: Forecasting and Control*.

## Inżynieria oprogramowania i architektura

11. Bass L., Clements P., Kazman R., *Software Architecture in Practice*, Addison-Wesley.
12. Fowler M., *Patterns of Enterprise Application Architecture*, Addison-Wesley.
13. Kleppmann M., *Designing Data-Intensive Applications*, O'Reilly Media.
14. Evans E., *Domain-Driven Design*, Addison-Wesley.

## Bezpieczeństwo

15. OWASP, *Application Security Verification Standard*.
16. OWASP, *Top 10 Web Application Security Risks*.
17. NIST, *Cybersecurity Framework*.
18. NIST, *AI Risk Management Framework*.

## Prywatność i odpowiedzialna AI

19. Rozporządzenie Parlamentu Europejskiego i Rady dotyczące ochrony danych osobowych — tekst obowiązujący właściwy dla analizowanego zakresu.
20. Literatura dotycząca privacy by design, minimalizacji danych i wyjaśnialnej sztucznej inteligencji.

## Dokumentacja technologii

21. Oficjalna dokumentacja języka Python.
22. Oficjalna dokumentacja FastAPI.
23. MongoDB, *Database Manual — Transactions*, https://www.mongodb.com/docs/manual/core/transactions/.
24. MongoDB, *Database Manual — Change Streams*, https://www.mongodb.com/docs/manual/changestreams/.
25. MongoDB, *Data Modeling in MongoDB*, https://www.mongodb.com/docs/manual/data-modeling/.
26. MongoDB, *PyMongo Driver Documentation*, https://www.mongodb.com/docs/languages/python/pymongo-driver/current/.
27. Oficjalna dokumentacja React i TypeScript.
28. Oficjalna dokumentacja scikit-learn.
29. Oficjalna dokumentacja Docker.

## Zasada cytowania

W części teoretycznej należy odróżniać:

- źródła naukowe używane do opisu metod,
- standardy używane do wymagań jakościowych,
- dokumentację techniczną używaną do opisu implementacji,
- akty prawne używane do analizy obowiązków.

Nie należy opierać części naukowej wyłącznie na blogach i materiałach marketingowych producentów.


---

# 24. MongoDB — instalacja i uruchomienie lokalne

## 24.1. Rekomendowany wariant

Dla projektu dyplomowego zalecane jest uruchamianie MongoDB przez Docker Compose. Zapewnia to identyczną konfigurację na różnych komputerach, łatwy reset danych demonstracyjnych oraz możliwość testowania transakcji wielodokumentowych i Change Streams.

Dokumentacja rozróżnia dwa profile:

- **local-dev** — jednoelementowy replica set bez uwierzytelniania, dostępny wyłącznie z komputera lokalnego i sieci Docker; zawiera tylko dane syntetyczne,
- **demo-secure** — MongoDB Atlas albo self-managed replica set z uwierzytelnianiem wewnętrznym keyfile/X.509, kontrolą użytkowników i TLS.

Profil lokalny celowo upraszcza konfigurację. Nie wolno go publikować w Internecie ani używać do danych rzeczywistych.

## 24.2. Wymagania

- Docker Desktop albo Docker Engine z Compose,
- wolny port `27017`,
- co najmniej 2 GB wolnej pamięci dla całego zestawu usług,
- plik `.env` poza kontrolą wersji.

## 24.3. Zmienne środowiskowe local-dev

```env
MONGO_DATABASE=ai_banking
MONGO_REPLICA_SET=rs0
MONGODB_URI=mongodb://mongodb:27017/ai_banking?replicaSet=rs0
```

Dla backendu uruchamianego bezpośrednio na komputerze:

```env
MONGODB_URI=mongodb://localhost:27017/ai_banking?replicaSet=rs0&directConnection=true
```

## 24.4. Docker Compose dla local-dev

```yaml
services:
  mongodb:
    image: mongo:8.0
    container_name: ai-banking-mongodb
    restart: unless-stopped
    command: ["mongod", "--replSet", "rs0", "--bind_ip_all"]
    ports:
      - "127.0.0.1:27017:27017"
    volumes:
      - mongodb_data:/data/db
    healthcheck:
      test:
        [
          "CMD",
          "mongosh",
          "--quiet",
          "--eval",
          "db.adminCommand({ ping: 1 }).ok"
        ]
      interval: 5s
      timeout: 5s
      retries: 30

  mongodb-init:
    image: mongo:8.0
    depends_on:
      mongodb:
        condition: service_healthy
    restart: "no"
    entrypoint:
      - bash
      - -c
      - |
        set -e
        mongosh mongodb:27017 --quiet --eval '
          try {
            const status = rs.status();
            print("Replica set already initialized: " + status.set);
          } catch (error) {
            rs.initiate({
              _id: "rs0",
              members: [{ _id: 0, host: "mongodb:27017" }]
            });
          }
        '
        until mongosh mongodb:27017 --quiet --eval 'db.hello().isWritablePrimary' | grep -q true; do
          sleep 2
        done
        echo "MongoDB replica set is ready"

volumes:
  mongodb_data:
```

Port jest przypięty do `127.0.0.1`, dlatego nie jest dostępny na zewnętrznym interfejsie sieciowym komputera. Nadal jest to profil bez uwierzytelniania i wymaga ostrożności.

Gotowe pliki przykładowe znajdują się w katalogu `examples/mongodb` repozytorium dokumentacji.

## 24.5. Uruchomienie

```bash
docker compose up -d mongodb mongodb-init
docker compose ps
```

Weryfikacja:

```bash
docker compose exec mongodb mongosh --quiet --eval \
  'rs.status().members.map(m => ({ name: m.name, state: m.stateStr }))'
```

Oczekiwany stan węzła: `PRIMARY`.

## 24.6. Inicjalizacja kolekcji, walidatorów i indeksów

Po uzyskaniu stanu PRIMARY backend lub osobny skrypt administracyjny uruchamia:

```bash
docker compose run --rm backend python -m scripts.mongodb_setup
```

Skrypt powinien:

1. połączyć się z bazą `ai_banking`,
2. utworzyć brakujące kolekcje,
3. zastosować walidatory JSON Schema,
4. utworzyć indeksy,
5. zapisać wersję schematu,
6. zakończyć się bez błędu przy ponownym uruchomieniu.

## 24.7. Połączenie aplikacji FastAPI

Wymagane zależności:

```text
fastapi
uvicorn[standard]
pymongo
pydantic
pydantic-settings
```

Przykładowa konfiguracja:

```python
from contextlib import asynccontextmanager
from typing import AsyncIterator

from fastapi import FastAPI
from pymongo import AsyncMongoClient

from app.settings import settings


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    client = AsyncMongoClient(
        settings.mongodb_uri,
        uuidRepresentation="standard",
        maxPoolSize=50,
        serverSelectionTimeoutMS=5000,
    )
    await client.admin.command("ping")

    app.state.mongo_client = client
    app.state.database = client[settings.mongodb_database]

    yield

    await client.close()


app = FastAPI(lifespan=lifespan)
```

Kod jest przykładem dokumentacyjnym. Ostateczne nazwy modułów muszą odpowiadać repozytorium aplikacji.

## 24.8. Test transakcji

Przed rozpoczęciem implementacji należy potwierdzić, że transakcje działają:

```javascript
const session = db.getMongo().startSession();
const testDb = session.getDatabase("ai_banking");

session.startTransaction();
try {
  testDb.healthcheck.insertOne({ created_at: new Date() });
  testDb.healthcheck_audit.insertOne({ type: "transaction_test" });
  session.commitTransaction();
} catch (error) {
  session.abortTransaction();
  throw error;
} finally {
  session.endSession();
}
```

Po teście dokumenty techniczne należy usunąć.

## 24.9. MongoDB Compass

Dla local-dev:

```text
mongodb://localhost:27017/ai_banking?replicaSet=rs0&directConnection=true
```

Compass służy wyłącznie do diagnostyki. Ręczna edycja krytycznych dokumentów finansowych nie powinna być standardową metodą administracji.

## 24.10. Zatrzymanie i reset

Zatrzymanie bez utraty danych:

```bash
docker compose down
```

Usunięcie lokalnych danych demonstracyjnych:

```bash
docker compose down -v
```

Drugie polecenie usuwa wolumen bazy. Powinno być wykonywane wyłącznie dla środowiska lokalnego lub demo po potwierdzeniu, że backup nie jest potrzebny.

## 24.11. Profil demo-secure

W środowisku dostępnym z sieci należy użyć jednego z wariantów:

1. MongoDB Atlas z TLS, osobnym użytkownikiem aplikacyjnym i ograniczoną listą adresów sieciowych;
2. self-managed replica set z `security.keyFile` albo X.509, RBAC i TLS.

Dla self-managed replica set samo ustawienie `--auth` jest niewystarczające. Członkowie zestawu muszą korzystać z uwierzytelniania wewnętrznego, np. wspólnego keyfile. Keyfile musi być chroniony uprawnieniami systemowymi i nie może być zapisany w repozytorium.

Wariant bez uwierzytelniania z punktu 24.4 nie jest dopuszczony dla profilu demo-secure.

## 24.12. MongoDB Atlas

MongoDB Atlas może zastąpić lokalny serwer w środowisku demonstracyjnym. Należy:

- utworzyć osobnego użytkownika aplikacyjnego,
- ograniczyć dozwolone adresy sieciowe,
- używać TLS,
- przechowywać URI jako sekret,
- nie używać rzeczywistych danych finansowych,
- ustawić limity kosztów i alerty,
- sprawdzić wymagania uczelni dotyczące usług chmurowych.


---

# Rejestr decyzji architektonicznych


# Rejestr decyzji architektonicznych

Architecture Decision Record opisuje istotną decyzję, jej kontekst, rozważane warianty i konsekwencje.

| ADR | Decyzja | Status |
|---|---|---|
| [ADR-0001](docs/adr/0001-modularny-monolit.md) | Modularny monolit i osobna usługa AI | Zaakceptowana |
| [ADR-0002](docs/adr/0002-dane-syntetyczne.md) | Dane syntetyczne jako główne źródło | Zaakceptowana |
| [ADR-0003](docs/adr/0003-ai-human-in-the-loop.md) | AI jako wsparcie, nie autonomiczny decydent | Zaakceptowana |
| [ADR-0004](docs/adr/0004-rest-api.md) | REST API i kontrakt OpenAPI | Zaakceptowana |

- [ADR-0005: MongoDB jako główna baza danych](docs/adr/0005-mongodb-primary-database.md)


# ADR-0001: Modularny monolit i osobna usługa AI

**Status:** Zaakceptowana  
**Data:** 2026-07-20

## Kontekst

Projekt musi być wystarczająco rozbudowany technicznie, ale możliwy do wykonania przez jednego autora. Modele AI mają inne zależności i cykl życia niż logika biznesowa.

## Rozważane warianty

1. jeden monolit zawierający wszystko,
2. pełne mikroserwisy,
3. modularny monolit oraz wydzielona usługa AI.

## Decyzja

Wybrano wariant trzeci.

## Uzasadnienie

- mniejsza złożoność niż mikroserwisy,
- czytelna separacja domeny i modeli,
- możliwość niezależnego wersjonowania modeli,
- prostsze testy i wdrożenie niż w wielu usługach.

## Konsekwencje

- konieczność zdefiniowania kontraktu backend–AI,
- potrzeba obsługi timeoutów i awarii sieci,
- backend pozostaje jednym wdrażanym komponentem biznesowym.


# ADR-0002: Dane syntetyczne jako główne źródło

**Status:** Zaakceptowana  
**Data:** 2026-07-20

## Kontekst

Rzeczywiste dane bankowe są poufne, trudno dostępne i mogą podlegać ograniczeniom prawnym oraz organizacyjnym.

## Decyzja

Eksperymenty wykorzystają dane syntetyczne generowane przez kontrolowany skrypt. Publiczne zbiory mogą zostać użyte jedynie jako dodatkowe źródło po analizie licencji i przydatności.

## Konsekwencje pozytywne

- powtarzalność,
- brak danych osobowych,
- możliwość kontrolowania liczby anomalii,
- łatwa demonstracja różnych profili.

## Konsekwencje negatywne

- ograniczona trafność zewnętrzna,
- ryzyko, że model nauczy się artefaktów generatora,
- konieczność jawnego opisania ograniczeń wniosków.


# ADR-0003: AI jako wsparcie, nie autonomiczny decydent

**Status:** Zaakceptowana  
**Data:** 2026-07-20

## Kontekst

Błędna klasyfikacja lub alarm może negatywnie wpłynąć na użytkownika. Projekt nie posiada pełnych procedur operacyjnych prawdziwego banku.

## Decyzja

Modele generują klasyfikacje, wyniki ryzyka, prognozy i sugestie. Nie blokują rachunku, nie wykonują przelewów i nie podejmują wiążących decyzji kredytowych.

## Konsekwencje

- interfejs musi umożliwiać korektę i feedback,
- alert musi być opisany jako nietypowość, nie potwierdzone oszustwo,
- system musi przechowywać decyzję człowieka,
- wyniki wymagają wyjaśnienia.


# ADR-0004: REST API i kontrakt OpenAPI

**Status:** Zaakceptowana  
**Data:** 2026-07-20

## Kontekst

Frontend, backend i usługa AI wymagają jednoznacznych kontraktów. Projekt potrzebuje też automatycznie czytelnej dokumentacji interfejsów.

## Decyzja

Publiczny backend udostępnia wersjonowane REST API opisane w OpenAPI. Komunikacja wewnętrzna z AI również wykorzystuje jawny kontrakt HTTP w pierwszej wersji.

## Konsekwencje

- łatwa integracja i testowanie,
- możliwość generowania klienta,
- konieczność utrzymywania zgodności specyfikacji i kodu,
- ograniczenie do modelu request-response dla predykcji synchronicznych.


# ADR-0005: MongoDB jako główna baza danych

- **Status:** zaakceptowana
- **Data:** 2026-07-23

## Kontekst

Projekt przechowuje dane o zróżnicowanej strukturze: rachunki, transakcje, wyniki modeli, rekomendacje, wyjaśnienia, konwersacje asystenta i logi audytowe. Autor zdecydował się zastąpić pierwotnie rozważaną relacyjną bazę danych rozwiązaniem dokumentowym.

Jednocześnie operacje wpływające na saldo wymagają atomowości, idempotencji i możliwości odtworzenia historii.

## Decyzja

Główną bazą systemu jest MongoDB uruchamiane jako replica set. Backend używa oficjalnego sterownika PyMongo Async.

Przyjęte reguły:

- transakcje finansowe są osobnymi, niezmiennymi dokumentami,
- rachunki i transakcje są połączone referencjami,
- małe struktury odczytywane razem mogą być osadzane,
- operacje wielodokumentowe używają transakcji MongoDB,
- krytyczne kolekcje mają walidatory JSON Schema,
- integralność jest dodatkowo egzekwowana indeksami unikalnymi,
- model językowy nie tworzy zapytań do MongoDB,
- format dokumentów i indeksy są wersjonowane.

## Konsekwencje pozytywne

- naturalne przechowywanie wyników AI i zróżnicowanych metadanych,
- prostsze mapowanie danych JSON z API,
- elastyczne rozszerzanie rekomendacji i wyjaśnień,
- możliwość użycia Change Streams,
- jeden oficjalny sterownik dla dostępu synchronicznego i asynchronicznego.

## Konsekwencje negatywne

- autor musi samodzielnie pilnować granic agregatów i referencji,
- brak kluczy obcych wymaga testów integralności,
- migracje dokumentów nadal są konieczne,
- replica set zwiększa złożoność środowiska lokalnego,
- niewłaściwe osadzanie może tworzyć dokumenty rosnące bez ograniczenia,
- elastyczny schemat może prowadzić do niespójności bez walidatorów.

## Odrzucone alternatywy

### PostgreSQL

Zapewnia silny model relacyjny i dojrzałe ograniczenia, ale nie został wybrany po decyzji o zastosowaniu MongoDB w całym projekcie.

### Dwie główne bazy danych

Jednoczesne użycie PostgreSQL i MongoDB zwiększyłoby zakres pracy, koszty integracji i liczbę scenariuszy awarii. Nie jest uzasadnione w prototypie jednoosobowym.

### MongoDB bez replica setu

Odrzucone, ponieważ uniemożliwiłoby realistyczne testowanie transakcji wielodokumentowych i Change Streams.


---

# Załącznik A — specyfikacja OpenAPI

```yaml
openapi: 3.1.0
info:
  title: AI Banking API
  version: 1.0.0
  description: >-
    Kontrakt API prototypu aplikacji bankowej wykorzystującej modele AI.
    Specyfikacja opisuje stan docelowy oparty na MongoDB i powinna być aktualizowana wraz z implementacją.
servers:
  - url: http://localhost:8000/api/v1
    description: Środowisko lokalne
security:
  - bearerAuth: []
tags:
  - name: Auth
  - name: Accounts
  - name: Transactions
  - name: Analytics
  - name: Alerts
  - name: Assistant
paths:
  /auth/register:
    post:
      tags: [Auth]
      security: []
      summary: Rejestracja użytkownika
      operationId: registerUser
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/RegisterRequest'
      responses:
        '201':
          description: Konto utworzone
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/User'
        '409':
          $ref: '#/components/responses/Conflict'
        '422':
          $ref: '#/components/responses/ValidationError'
  /auth/login:
    post:
      tags: [Auth]
      security: []
      summary: Logowanie
      operationId: loginUser
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/LoginRequest'
      responses:
        '200':
          description: Tokeny sesji
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/TokenPair'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '429':
          description: Przekroczono limit prób
  /auth/logout:
    post:
      tags: [Auth]
      summary: Wylogowanie i unieważnienie sesji
      operationId: logoutUser
      responses:
        '204':
          description: Wylogowano
        '401':
          $ref: '#/components/responses/Unauthorized'
  /accounts:
    get:
      tags: [Accounts]
      summary: Lista rachunków użytkownika
      operationId: listAccounts
      responses:
        '200':
          description: Lista rachunków
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: '#/components/schemas/Account'
        '401':
          $ref: '#/components/responses/Unauthorized'
  /accounts/{accountId}:
    get:
      tags: [Accounts]
      summary: Szczegóły rachunku
      operationId: getAccount
      parameters:
        - $ref: '#/components/parameters/AccountId'
      responses:
        '200':
          description: Rachunek
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Account'
        '404':
          $ref: '#/components/responses/NotFound'
  /accounts/{accountId}/transactions:
    get:
      tags: [Transactions]
      summary: Historia transakcji
      operationId: listTransactions
      parameters:
        - $ref: '#/components/parameters/AccountId'
        - name: page
          in: query
          schema:
            type: integer
            minimum: 1
            default: 1
        - name: page_size
          in: query
          schema:
            type: integer
            minimum: 1
            maximum: 100
            default: 50
        - name: date_from
          in: query
          schema:
            type: string
            format: date
        - name: date_to
          in: query
          schema:
            type: string
            format: date
        - name: category
          in: query
          schema:
            type: string
        - name: query
          in: query
          schema:
            type: string
            maxLength: 100
      responses:
        '200':
          description: Strona transakcji
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/TransactionPage'
        '404':
          $ref: '#/components/responses/NotFound'
    post:
      tags: [Transactions]
      summary: Dodanie transakcji testowej
      operationId: createTransaction
      parameters:
        - $ref: '#/components/parameters/AccountId'
        - name: Idempotency-Key
          in: header
          required: true
          schema:
            type: string
            minLength: 16
            maxLength: 100
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/CreateTransactionRequest'
      responses:
        '201':
          description: Transakcja zapisana
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Transaction'
        '409':
          $ref: '#/components/responses/Conflict'
        '422':
          $ref: '#/components/responses/ValidationError'
  /transactions/{transactionId}/category:
    patch:
      tags: [Transactions]
      summary: Korekta kategorii
      operationId: correctTransactionCategory
      parameters:
        - $ref: '#/components/parameters/TransactionId'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [category_code]
              properties:
                category_code:
                  type: string
                  maxLength: 50
      responses:
        '200':
          description: Zaktualizowana transakcja
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Transaction'
        '404':
          $ref: '#/components/responses/NotFound'
  /analytics/summary:
    get:
      tags: [Analytics]
      summary: Podsumowanie finansowe
      operationId: getFinancialSummary
      parameters:
        - name: date_from
          in: query
          required: true
          schema:
            type: string
            format: date
        - name: date_to
          in: query
          required: true
          schema:
            type: string
            format: date
      responses:
        '200':
          description: Podsumowanie
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/FinancialSummary'
  /forecasts/month-end:
    get:
      tags: [Analytics]
      summary: Prognoza salda na koniec miesiąca
      operationId: getMonthEndForecast
      responses:
        '200':
          description: Prognoza
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Forecast'
        '503':
          description: Prognoza chwilowo niedostępna
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ErrorResponse'
  /alerts:
    get:
      tags: [Alerts]
      summary: Lista alertów użytkownika
      operationId: listAlerts
      parameters:
        - name: status
          in: query
          schema:
            type: string
            enum: [open, under_review, confirmed, false_positive, closed]
      responses:
        '200':
          description: Alerty
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: '#/components/schemas/Alert'
  /alerts/{alertId}/decision:
    post:
      tags: [Alerts]
      summary: Decyzja użytkownika dotycząca alertu
      operationId: decideAlert
      parameters:
        - name: alertId
          in: path
          required: true
          schema:
            type: string
            format: uuid
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [decision]
              properties:
                decision:
                  type: string
                  enum: [recognized, not_recognized, review_later]
                comment:
                  type: string
                  maxLength: 500
      responses:
        '200':
          description: Zaktualizowany alert
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Alert'
  /assistant/query:
    post:
      tags: [Assistant]
      summary: Pytanie do asystenta finansowego
      operationId: queryAssistant
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [question]
              properties:
                question:
                  type: string
                  minLength: 1
                  maxLength: 1000
                conversation_id:
                  type: string
                  format: uuid
                  nullable: true
      responses:
        '200':
          description: Odpowiedź asystenta
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/AssistantAnswer'
        '422':
          $ref: '#/components/responses/ValidationError'
components:
  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT
  parameters:
    AccountId:
      name: accountId
      in: path
      required: true
      schema:
        type: string
        format: uuid
    TransactionId:
      name: transactionId
      in: path
      required: true
      schema:
        type: string
        format: uuid
  responses:
    Unauthorized:
      description: Brak poprawnego uwierzytelnienia
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/ErrorResponse'
    NotFound:
      description: Zasób nie istnieje lub użytkownik nie ma do niego dostępu
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/ErrorResponse'
    Conflict:
      description: Konflikt stanu lub duplikat
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/ErrorResponse'
    ValidationError:
      description: Niepoprawne dane wejściowe
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/ErrorResponse'
  schemas:
    RegisterRequest:
      type: object
      required: [email, password]
      properties:
        email:
          type: string
          format: email
          maxLength: 254
        password:
          type: string
          minLength: 12
          maxLength: 128
    LoginRequest:
      type: object
      required: [email, password]
      properties:
        email:
          type: string
          format: email
        password:
          type: string
        mfa_code:
          type: string
          nullable: true
    TokenPair:
      type: object
      required: [access_token, refresh_token, token_type, expires_in]
      properties:
        access_token:
          type: string
        refresh_token:
          type: string
        token_type:
          type: string
          const: bearer
        expires_in:
          type: integer
          minimum: 1
    User:
      type: object
      required: [id, email, role, is_active, created_at]
      properties:
        id:
          type: string
          format: uuid
        email:
          type: string
          format: email
        role:
          type: string
          enum: [client, analyst, admin]
        is_active:
          type: boolean
        created_at:
          type: string
          format: date-time
    Account:
      type: object
      required: [id, name, currency, balance]
      properties:
        id:
          type: string
          format: uuid
        name:
          type: string
        iban_masked:
          type: string
        currency:
          type: string
          pattern: '^[A-Z]{3}$'
        balance:
          type: string
          pattern: '^-?[0-9]+(\.[0-9]{1,4})?$'
    CreateTransactionRequest:
      type: object
      required: [type, amount, currency, booked_at]
      properties:
        type:
          type: string
          enum: [debit, credit]
        amount:
          type: string
          pattern: '^[0-9]+(\.[0-9]{1,4})?$'
        currency:
          type: string
          pattern: '^[A-Z]{3}$'
        counterparty:
          type: string
          maxLength: 160
        description:
          type: string
          maxLength: 500
        booked_at:
          type: string
          format: date-time
    Transaction:
      type: object
      required: [id, account_id, type, amount, currency, booked_at, analysis_status]
      properties:
        id:
          type: string
          format: uuid
        account_id:
          type: string
          format: uuid
        type:
          type: string
          enum: [debit, credit]
        amount:
          type: string
        currency:
          type: string
        counterparty:
          type: string
          nullable: true
        description:
          type: string
          nullable: true
        category:
          $ref: '#/components/schemas/CategoryPrediction'
        anomaly:
          $ref: '#/components/schemas/AnomalyResult'
        analysis_status:
          type: string
          enum: [completed, pending, failed]
        booked_at:
          type: string
          format: date-time
    TransactionPage:
      type: object
      required: [items, page, page_size, total]
      properties:
        items:
          type: array
          items:
            $ref: '#/components/schemas/Transaction'
        page:
          type: integer
        page_size:
          type: integer
        total:
          type: integer
    CategoryPrediction:
      type: object
      nullable: true
      properties:
        code:
          type: string
        label:
          type: string
        confidence:
          type: number
          minimum: 0
          maximum: 1
        model_version:
          type: string
        corrected_by_user:
          type: boolean
    AnomalyResult:
      type: object
      nullable: true
      properties:
        risk_score:
          type: number
          minimum: 0
          maximum: 1
        severity:
          type: string
          enum: [none, low, medium, high, critical]
        model_version:
          type: string
        explanation:
          type: array
          items:
            type: string
    FinancialSummary:
      type: object
      required: [date_from, date_to, income, expenses, currency]
      properties:
        date_from:
          type: string
          format: date
        date_to:
          type: string
          format: date
        income:
          type: string
        expenses:
          type: string
        net_change:
          type: string
        currency:
          type: string
        categories:
          type: array
          items:
            type: object
            properties:
              category:
                type: string
              amount:
                type: string
    Forecast:
      type: object
      required: [target_date, predicted_balance, currency, model_version, generated_at]
      properties:
        target_date:
          type: string
          format: date
        predicted_balance:
          type: string
        lower_bound:
          type: string
          nullable: true
        upper_bound:
          type: string
          nullable: true
        currency:
          type: string
        model_version:
          type: string
        generated_at:
          type: string
          format: date-time
        assumptions:
          type: array
          items:
            type: string
    Alert:
      type: object
      required: [id, transaction_id, severity, risk_score, status, created_at]
      properties:
        id:
          type: string
          format: uuid
        transaction_id:
          type: string
          format: uuid
        severity:
          type: string
        risk_score:
          type: number
        status:
          type: string
        explanation:
          type: array
          items:
            type: string
        user_decision:
          type: string
          nullable: true
        created_at:
          type: string
          format: date-time
    AssistantAnswer:
      type: object
      required: [conversation_id, answer, generated_at]
      properties:
        conversation_id:
          type: string
          format: uuid
        answer:
          type: string
        source_period:
          type: object
          nullable: true
          properties:
            date_from:
              type: string
              format: date
            date_to:
              type: string
              format: date
        data_points:
          type: array
          items:
            type: object
            additionalProperties: true
        limitations:
          type: array
          items:
            type: string
        generated_at:
          type: string
          format: date-time
    ErrorResponse:
      type: object
      required: [error]
      properties:
        error:
          type: object
          required: [code, message, correlation_id]
          properties:
            code:
              type: string
            message:
              type: string
            details:
              type: array
              items:
                type: object
                additionalProperties: true
            correlation_id:
              type: string

```

# TODO

## Bis zum nächsten Termin

* [ ]  Abschnitt 05 fertig machen
  * [ ]  Aufgabenblatt
* [X]  MuLö Hermite
* [X]  Abschnitt 04 fertigmachen
  * [X]  Elastisch gelagerter Balken: Die Musterlösung verwendet `hermitefunctions(…, midnode=true)`, der Tipp auf
    dem Blatt `hermitefunctions(nodes)`. Entweder `midnode=true` in den Tipp oder die Lösung mit mehreren Elementen.
  * [X]  `aufgaben/reserve/01-exakte-loesung.qmd` enthält noch die alte Mathematica-Formel statt der geschlossenen
    Lösung.
* [X]  Beim Rendern prüfen: Lösungsblätter 01 und 03 (Lösung in der Aufgabe, auf dem Aufgabenblatt nicht zu
  sehen, Größe der neuen PNGs), Plotgröße in Typst (`is_typst()` in `_setup.jl`), `fig-align` bei Bildern ohne
  Bildunterschrift.
* [X]  Baustein 05 überarbeiten: alte Überschriften (`# Aufgabe 5.2b`), `IntervalSets` fehlt in der Projektvorlage
  (ohne ist `..` mehrdeutig), `DimensionMismatch` in `fem.jl:41` (vermutlich `nodeindices` eines Knotens leer in
  der aktuellen MMJMesh-Version), im Notebook `Ω` durch `0 .. l` ersetzen (wie in 04).

## Inhalte langfristig

- [X]  Musterlösungen zu den Aufgaben auf Papier (Herleitungen, Skizzen, Handrechnungen) erstellen. Material:
  Musterlösungen zu den LaTeX-Übungsblättern in `../../numPDE/04-uebungsaufgaben/uebungsblatt-*/01-musterloesung`.
  Erledigt für 01 und 03.
- [ ]  Baustein **Elastizität** anlegen. Inhalt: ebene Elastizität, Finite-Elemente-Formulierung mit mehreren
  Feldern. Material: Notizen NP 2D 08, Skript 1.0 Kapitel 3, Lösungs-Notebooks `11-elasticity2d*` und `cst.jl` in
  `../../numPDE_2.0/loesungen`.
- [ ]  Baustein **Geometrisch nichtlineare Analyse** anlegen. Inhalt: Grundlagen der nichtlinearen
  Kontinuumsmechanik, Finite-Elemente-Diskretisierung, Lösung des nichtlinearen Gleichungssystems. Material: Skript
  1.0 Kapitel 4, `../../numPDE/07-matlab/05-nonlinear-structural-mechanics`.
- [ ]  Skript zur Veranstaltung schreiben und die Folien daraus ableiten. Bis dahin sind die Folien die
  handschriftlichen Notizen (`bausteine/*/folien/notizen/`, seitenweise eingebunden in `folien/folien.qmd`).
- [ ]  In den Aufgaben Abschnitte als `###`-Überschriften statt fett gesetzter Absätze (`**Auf dem Papier
  lösen**`, `**Zu Punkt 1**`, …), weil sie eine logische Gliederung sind. So ist es in Mathe B; die Größe der
  `###` kommt aus `tinh-assignments`.
- [ ]  Zum Nachdenken, nicht in diesem Semester: Assemblierung ohne Funktionen, die Funktionen zurückgeben (`heat_ke(λ)`, `pile_ke(EA, C)` usw. mit `setdata!(…, :kefunc, …)`), das ist für die Studierenden zu schwierig.
  - Idee: ein Struct je Teilgebiet bzw. Randabschnitt mit den Daten seines Terms der schwachen Form, z.B. `struct Heat; λ; w; end` und `struct Robin; h; θs; end`, beim Bohrpfahl `Pile(EA, C, n)`, `Spring(S)`, `Force(F)`. Gespeichert wie bisher über Gruppen im Netz, aber unter einem Schlüssel: `setdata!(group(m, :S1), :props, Heat(1.0, 250.0))`.
  - Welche Formel gilt, entscheidet der Typ des zweiten Arguments: `ke(e, p::Heat)`, `re(e, p::Heat)`, `ke(g, p::Robin)`, `re(g, p::Robin)`. Für Elemente ohne Daten liefert `data` `nothing`, dafür `ke(e, ::Nothing) = zeros(nnodes(e), nnodes(e))` und `re(e, ::Nothing) = zeros(nnodes(e))`.
  - `assemble_kr(m)` ohne `if`: `p = data(e, :props)`, `K[I, I] += ke(e, p)`, `r[I] += re(e, p)`. Keine Funktionen als Werte, kein überladener Aufruf.
  - Folgen: Pro Element gilt der Struct der kleinsten Gruppe, `w` muss also in jeder Gruppe stehen (nicht mehr λ je Teilgebiet und `w` für `:elements`). Structs mit nur einem Beitrag (`Spring`, `Force`) brauchen Nullbeiträge `re(n, ::Spring)` und `ke(n, ::Force)`, oder allgemein `ke(e, p)` statt `ke(e, ::Nothing)` (kürzer, aber eine vergessene Methode ergibt stillschweigend null).
  - Performance: kein Problem, eher schneller als jetzt (einmal `data` je Element statt bis zu viermal `hasdata`/`data`, jedes sucht alle Gruppen durch); die Nullbeiträge fallen nicht ins Gewicht. Was bremst, ist das volle `K` und `K \ r`.
  - Betroffen: Bohrpfahl 05 („Parametrisierte Funktionen“ wird zu einer Aufgabe über die Structs, „Assemblierung mit Netz“ und „Funktion für die Assemblierung“ anpassen), `src/` und `setdata!`-Zeilen in Wärmeleitung 04–08.
  - Verworfen: anonyme Funktionen (`e -> heat_ke(e, λ)`, dasselbe Problem, fällt nur weniger auf), Structs mit überladenem Aufruf (`(ke::HeatKe)(e)`, durch Dispatch über das zweite Argument überflüssig), eine Funktion je Term der schwachen Form (Schleife mehrfach, allgemeines `assemble_kr` geht verloren), ein `HeatProblem` mit Eigenschaften je Gruppenname als NamedTuples (Komma bei einem Eintrag, Tippfehler ergeben stillschweigend 0).

## Extension `tinh`

- [ ]  Informatik und Mathe B wie hier auf `tinh-notebook` und `.tinh-solution`/`.tinh-scaffold` umstellen (siehe
  `todo.md` in quarto-tinh); in Mathe B zusätzlich die `.sol.qmd` als `.tinh-solution` in die Aufgaben übernehmen.
- [ ]  In der Extension eine Funktion `#demo("…")` für Demo-Folien (einheitlich gestaltet, z.B. Notebook-Symbol
  und farbiger Hintergrund). Bis dahin sind Demos normale Folien `## Demo: …` mit den Abschnitten im Folien-Notebook
  (bisher in 01 bis 03).
- [ ]  `#notiz` in die Extension `tinh-slides-typst` übernehmen
  (`~/sciebo/lehrveranstaltungen/quarto-tinh`, dann `make update-extension`). Danach die Definitionen in
  `lernpfad/folien/_metadata.yml` und die Kopie in `bausteine/_metadata.yml` löschen. Vorteil: Folien lassen sich
  direkt in `bausteine/` ansehen, und Informatik und Mathe B können die Funktion mitbenutzen.
- [ ]  In der Extension zusätzlich eine Funktion, die eine PDF-Seite als Bild über die ganze Folienbreite einbindet
  (normale Folie mit Titel, nicht randlos wie `#notiz`), z.B. für einzelne Ausschnitte aus Notizen oder Skizzen.

## Lernpfad-Skript

- [ ]  Videos wie in numMat (`../../numMat_2.1/unterlagen`) im Feld `videos` in `about.yaml` des jeweiligen
  Bausteins festhalten (Liste mit `titel`, `dauer`, `link`) statt in `videos.md`; danach `videos.md` löschen.
- [ ]  Prüfen, ob die Kopie von `_metadata.yml` nach `c/` (`copy_common_files`) nötig ist: Quarto liest die
  `_metadata.yml` aller Ordner bis zur Projektwurzel, also auch `lernpfad/aufgaben/_metadata.yml` beim Rendern von
  `c/`. Haken: relative Pfade (`bibliography`, `csl`) beziehen sich vermutlich auf den Ordner der
  `_metadata.yml`. Gleiche Lösung wie in Informatik.
- [ ]  Idee, nicht dringend: `skripte/make-learning-path.jl` mit dem Informatik-Projekt
  (`../../informatik-master_2.0/unterlagen/skripte/lernpfad-zusammenstellen.jl`) zusammenführen, z.B. als gemeinsames Repo analog zu `tinh`.
  Unterschiede: Zip-Inhalte (C# bzw. Julia), `teil` in Folientitel und Buchteilen, `veranstaltung` nur hier,
  Duplikat-Check und dotnet nur in Informatik. Angehen, sobald dieselbe Verbesserung mehrfach in beiden Kopien
  nachgezogen werden muss. Mathe B bleibt außen vor (R-Pipeline mit Submodulen, zu verschieden).

- [ ]  Im Skript „assignment“ durch „exercise“ ersetzen (Bezeichnung wie in loi-moi: exercise = Aufgabe).

## Erledigt

- [X]  Aufgabenblätter ohne Inhaltsverzeichnis
- [X]  Bibliographie bei Aufgaben pdf raus
- [X]  Folien nur als PDF
- [X]  Simplify issue in MMJMesh - broken test
- [X]  DotMaps ist aus der Projektvorlage entfernt: Aufgabentext 4.1 (`04-numerische-loesung/aufgaben/01-exakte-loesung.qmd`)
  und die Musterlösungen in 04 und 05 von `p = DotMap()` auf NamedTuples umstellen (wie in 07).
- [X]  Folien zur Einführung (`lernpfad/veranstaltung/einfuehrung/folien.qmd`) zusätzlich als PDF
  (`tinh-slides-typst` neben Reveal.js). Prüfen, wie
  revealjs-spezifische Klassen wie `.down80` im PDF wirken.

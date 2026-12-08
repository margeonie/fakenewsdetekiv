# Misinformation Game

Eine Offline-Web-App für einen Medienkompetenz-Workshop mit Kindern von etwa 10 bis 14 Jahren. Die Kinder entscheiden bei Social-Media-Beiträgen, ob die Nachricht echt, unsicher oder falsch ist. Alle Spielbilder sind KI-generiert; gesucht wird nicht nach KI-Merkmalen, sondern nach Hinweisen darauf, ob die Behauptung stimmen kann.

## Lokal spielen

`index.html` im Browser öffnen. Die App benötigt weder einen Webserver noch eine Internetverbindung. Denkzeit, Ton und Kartenmischung werden – sofern der Browser es erlaubt – im `localStorage` dieses Browsers gespeichert.

## Auf GitHub Pages veröffentlichen

1. `index.html`, `style.css`, `app.js`, `cards.js` und den Ordner `img/` in ein GitHub-Repository laden.
2. Im Repository **Settings → Pages** öffnen.
3. Als Quelle **Deploy from a branch** auswählen, den Branch `main` und den Ordner `/ (root)` festlegen und speichern.
4. Nach dem Veröffentlichen die von GitHub Pages angezeigte Adresse öffnen. Es gibt keinen Build-Schritt.

## Bedienung im Workshop

- **Leertaste**, **Enter** oder **Pfeil rechts**: nächster Schritt.
- **Pfeil links**: zurück.
- **F** oder die Vollbild-Schaltfläche: Vollbild ein- oder ausschalten.
- Mit der Maus die gut sichtbaren Schaltflächen benutzen. Die Kinder stellen sich im Raum auf die Felder **1 ECHT**, **2 UNSICHER** und **3 FALSCH**.
- Ablauf pro Karte: Post anzeigen → Denkzeit → Countdown → Lösung mit Hintergrundinfos → nächste Karte. Die Antwortfelder erscheinen erst mit der Lösung. **Pfeil links** springt aus Denkzeit, Countdown oder Lösung zurück zum Post derselben Karte.

## Karten ergänzen

1. Das Beitragsbild als `img/post11.jpg`, das Profilbild als `img/avatar11.jpg` speichern. Für weitere Karten die Nummern fortlaufend vergeben. Die Bilder werden lokal eingebunden; es werden keine externen Bilddienste benötigt.
2. In `cards.js` ein weiteres Objekt an `window.GAME_CARDS` anhängen. Die Bildpfade müssen zu den Dateinamen passen:

```js
{
  number: 11,
  username: "Beispiel_Konto",
  time: "1 Std.",
  likes: 42,
  comments: 3,
  image: "img/post11.jpg",
  avatar: "img/avatar11.jpg",
  text: "Der vollständige Beitragstext mit Hashtags #beispiel",
  verdict: "unsicher",
  explanation: "Eine kurze Erklärung in einfacher Sprache mit der ihr-Anrede.",
  checks: [
    "Ein erster Hinweis, den ihr prüfen könnt.",
    "Ein zweiter Hinweis aus einer verlässlichen Quelle."
  ]
}
```

`verdict` ist genau einer dieser Werte: `"echt"`, `"unsicher"` oder `"falsch"`. Ergänzt zu jeder Karte zwei bis drei konkrete Punkte unter `checks`. Die Nummern sollten eindeutig sein.

## Dateien

- `index.html`, `style.css`, `app.js`: Oberfläche und Spielablauf
- `cards.js`: Kartentexte, Auflösungen und Prüfhinweise
- `img/`: Beitrags- und Profilbilder

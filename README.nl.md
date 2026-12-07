# Usage Today Card

*English: [README.md](README.md)*

Een dashboardkaart voor Home Assistant die het verbruik van vandaag van een
meter laat zien (gas, stroom of water): de hoeveelheid tot nu toe, wat het
kost, het tarief en een staafgrafiek per uur.

![Tegels met verbruik van vandaag](docs/images/usage.png)

- Tik op een staafje om het verbruik van dat uur te zien.
- Het lopende uur is iets lichter: dat is nog niet compleet.
- Net na middernacht toont de kaart nul en een lege grafiek.
- Tik ergens anders op de tegel voor de geschiedenis van de sensor.

De getallen komen uit de eigen **statistieken** van Home Assistant, dezelfde die
het Energie-dashboard gebruikt. Je hebt geen andere kaarten nodig.

## Welke sensor?

Elke sensor met statistieken werkt. Twee gangbare manieren:

- **Een P1-meter** (bijvoorbeeld HomeWizard of DSMR): kies de meterstand, zoals
  *Total gas* (m³) of *Energy import* (kWh). De kaart rekent het verbruik van
  vandaag zelf uit. Voeg een tarief-sensor of een vaste prijs toe om de kosten
  te zien.
- **De integratie van je energieleverancier** (bijvoorbeeld Zonneplan): kies de
  sensor met het verbruik van vandaag, en als die er zijn de sensoren met de
  kosten van vandaag en het huidige tarief.

Gas komt alleen bij de P1-meter binnen als de gasmeter aan de slimme
elektriciteitsmeter gekoppeld is. Gas via de integratie van een leverancier kan
met vertraging binnenkomen; de laatste uren blijven dan een tijdje leeg.

## Installeren

### Via de Marketplace

1. Ga in Home Assistant naar **Settings → Marketplace**.
2. Voeg deze repository toe als eigen repository:
   `https://github.com/ErwinWester-67/usage-today-card`, type **Dashboard**.
   Daarvoor moet je GitHub-account gekoppeld zijn.
3. Open **Usage Today Card** en download hem.
4. Herlaad de pagina (Ctrl+F5, of trek omlaag in de app).

### Met de hand

1. Kopieer `usage-today-card.js` naar de map `www` in je
   Home Assistant-configuratiemap (`/config/www/`), bijvoorbeeld met de app
   Studio Code Server of Samba. Moest je `www` aanmaken, herstart Home
   Assistant dan één keer.
2. Ga naar **Settings → Dashboards → ⋮ → Resources → Add resource**:
   URL `/local/usage-today-card.js?v=0.1.0`, type **JavaScript module**.
   Geen **Resources**? Zet **Advanced mode** aan in je gebruikersprofiel.
3. Herlaad de pagina (Ctrl+F5).

Bij een update vervang je het bestand en verhoog je het nummer achter `?v=`.

## Een tegel toevoegen

**Edit dashboard → Add card**, zoek op **Usage today** en kies de meter. Alle
opties stel je in de editor in:

| Optie | Standaard | Betekenis |
|---|---|---|
| `entity` | | Meter-sensor: een meterstand of het verbruik van vandaag |
| `name` | naam van de sensor | Naam op de tegel |
| `cost_entity` | geen | Sensor met de kosten van vandaag |
| `tariff_entity` | geen | Sensor met het tarief per eenheid |
| `price` | geen | Vaste prijs per eenheid, als er geen tarief-sensor is |
| `decimals` | `2` | Decimalen van het verbruik |
| `color` | okergeel | Kleur van de tegel (`[r, g, b]` of een CSS-kleur) |
| `bar_color` | wit | Kleur van de staafjes |
| `show_chart` | `true` | De grafiek per uur |
| `language` | `auto` | `auto` volgt Home Assistant; of `nl`, `en` |

Zonder `cost_entity` rekent de kaart de kosten uit als verbruik × tarief. Een
kosten-sensor van je leverancier kan ook toeslagen bevatten die de kaart niet
kent.

In YAML:

```yaml
type: custom:usage-today-card
entity: sensor.p1_meter_total_gas
name: Gas vandaag
price: 1.45
```

Meer: zie [examples/dashboard.yaml](examples/dashboard.yaml).

## Feedback

Vragen, ideeën of problemen: maak een
[issue](https://github.com/ErwinWester-67/usage-today-card/issues) aan.

## Licentie

[GPL-3.0](LICENSE): je mag de kaart gebruiken, aanpassen en delen, zolang
aangepaste versies open source blijven onder dezelfde licentie.

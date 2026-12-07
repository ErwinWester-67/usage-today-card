# Usage Today Card

*Nederlands: [README.nl.md](README.nl.md)*

A dashboard card for Home Assistant that shows today's usage of a meter (gas,
electricity or water): the amount so far, what it costs, the tariff, and a bar
chart per hour.

![Usage today tiles](docs/images/usage.png)

- Tap a bar to see the usage of that hour.
- The current hour is shown a little lighter: it is not complete yet.
- Just after midnight the card shows zero and an empty chart.
- Tap elsewhere on the tile for the sensor's history.

The numbers come from Home Assistant's own **statistics**, the same ones the
Energy dashboard uses. You need no other cards.

## Which sensor?

Any sensor that keeps statistics works. Two common ways:

- **A P1 meter** (for example HomeWizard or DSMR): pick the meter reading,
  such as *Total gas* (m³) or *Energy import* (kWh). The card works out
  today's usage by itself. Add a tariff sensor or a fixed price to see the
  costs.
- **Your energy supplier's integration** (for example Zonneplan): pick the
  sensor with today's usage, and if available the sensors with today's costs
  and the current tariff.

Gas reaches the P1 meter only when the gas meter is linked to the smart
electricity meter. Gas from a supplier's integration can arrive with some
delay, so the last hours may stay empty for a while.

## Installation

### Through the Marketplace

1. In Home Assistant go to **Settings → Marketplace**.
2. Add this repository as a custom repository:
   `https://github.com/ErwinWester-67/usage-today-card`, type **Dashboard**.
   You need to have linked your GitHub account for this.
3. Open **Usage Today Card** and download it.
4. Reload the page (Ctrl+F5, or pull down in the app).

### By hand

1. Copy `usage-today-card.js` to the folder `www` in your Home Assistant
   configuration folder (`/config/www/`), for example with the Studio Code
   Server or Samba app. If you have to create `www`, restart Home Assistant
   once afterwards.
2. Go to **Settings → Dashboards → ⋮ → Resources → Add resource**:
   URL `/local/usage-today-card.js?v=0.1.0`, type **JavaScript module**.
   No **Resources**? Turn on **Advanced mode** in your user profile.
3. Reload the page (Ctrl+F5).

For an update, replace the file and raise the number after `?v=`.

## Adding a tile

**Edit dashboard → Add card**, search for **Usage today** and pick the meter.
All options can be set in the editor:

| Option | Default | Meaning |
|---|---|---|
| `entity` | | Meter sensor: a meter reading or today's usage |
| `name` | the sensor's name | Name on the tile |
| `cost_entity` | none | Sensor with today's costs |
| `tariff_entity` | none | Sensor with the tariff per unit |
| `price` | none | Fixed price per unit, when there is no tariff sensor |
| `decimals` | `2` | Decimals of the usage |
| `color` | ochre | Colour of the tile (`[r, g, b]` or a CSS colour) |
| `bar_color` | white | Colour of the bars |
| `show_chart` | `true` | The chart per hour |
| `language` | `auto` | `auto` follows Home Assistant; or `nl`, `en` |

Without `cost_entity` the card calculates the costs as usage × tariff. A
supplier's own cost sensor may include charges the card does not know about.

In YAML:

```yaml
type: custom:usage-today-card
entity: sensor.p1_meter_total_gas
name: Gas today
price: 1.45
```

More: see [examples/dashboard.yaml](examples/dashboard.yaml).

## Feedback

Questions, ideas or problems: open an
[issue](https://github.com/ErwinWester-67/usage-today-card/issues).

## License

[GPL-3.0](LICENSE): you may use, change and share the card, as long as changed
versions stay open source under the same license.

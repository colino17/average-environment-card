# Average Environment Card
An above average custom card for [Home Assistant](https://www.home-assistant.io/) designed to display average temperatures, humidity levels, and air quality.

## How to Install
1. Open the "Marketplace" from Home Assistant Settings.
2. Choose the "Add from link" option in the top right and add [https://github.com/colino17/average-environment-card](https://github.com/colino17/average-environment-card)
3. Install the newly added card in the same manner as any other Marketplace item.

## How to Configure
All settings can be configured via the UI, or via YAML. An example of the latter is below:

```yaml
type: custom:average-environment-card
# CHOOSE EITHER "bright" (DEFAULT) OR "soft" THEMING FOR PILLS
pill_style: bright
temperature:
  entities:
    - entity: sensor.living_room_temperature
      name: Living Room
    - entity: sensor.kitchen_temperature
      name: Kitchen
    - entity: sensor.outside_temperature
      name: Outside
      average: false
  cool_below: 18
  warm_above: 24
humidity:
  entities:
    - sensor.kitchen_humidity
    - sensor.living_room_humidity
  dry_below: 30
  humid_above: 60
air_quality:
  entities:
    - sensor.kitchen_air_quality
    - sensor.workbench_air_quality
  good_max: 12
  moderate_max: 35
```

## Screenshots
<img width="488" height="418" alt="Screenshot_2026-12-10_02-12-53" src="https://github.com/user-attachments/assets/7646eb49-4979-49c0-88b2-97a27809666d" />

## Disclosure
Claude was heavily used to assist the development of the subject code.

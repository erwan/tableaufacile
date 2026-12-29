/**
 * Icon catalogue (Material Design Icons @mdi/js — Apache 2.0 + custom 24x24 IEC
 * modular symbols), French appliance aliases, accent-insensitive normalisation,
 * and fuzzy matching for typo suggestions.
 */

import {
  mdiAirConditioner,
  mdiAirPurifier,
  mdiAlarmPanel,
  mdiAwning,
  mdiBarn,
  mdiBathtub,
  mdiBatteryCharging,
  mdiBed,
  mdiBell,
  mdiBlindsHorizontal,
  mdiBottleWine,
  mdiCctv,
  mdiCeilingLight,
  mdiCheckboxBlankOutline,
  mdiClockTimeFourOutline,
  mdiCoffeeMaker,
  mdiDesk,
  mdiDesktopClassic,
  mdiDishwasher,
  mdiDoorbell,
  mdiDoorbellVideo,
  mdiElectricSwitch,
  mdiElevator,
  mdiEthernet,
  mdiEvStation,
  mdiFan,
  mdiFire,
  mdiFireplace,
  mdiFlashAlert,
  mdiFridge,
  mdiFridgeOutline,
  mdiFuse,
  mdiGarage,
  mdiGate,
  mdiGeneratorPortable,
  mdiHeatingCoil,
  mdiHeatPump,
  mdiHomeAutomation,
  mdiHotTub,
  mdiHvac,
  mdiInduction,
  mdiLamp,
  mdiLightbulb,
  mdiLightbulbSpot,
  mdiMeterElectric,
  mdiMicrowave,
  mdiOutdoorLamp,
  mdiPool,
  mdiPowerPlug,
  mdiPowerSocketEu,
  mdiPowerSocketFr,
  mdiPowerStandby,
  mdiRadiator,
  mdiRobotMower,
  mdiRouterWireless,
  mdiSatelliteVariant,
  mdiServer,
  mdiShower,
  mdiSmokeDetectorVariant,
  mdiSnowflake,
  mdiSofa,
  mdiSolarPowerVariant,
  mdiSprinklerVariant,
  mdiStairs,
  mdiStove,
  mdiSunClock,
  mdiTelevision,
  mdiThemeLightDark,
  mdiThermostat,
  mdiTimerOutline,
  mdiToggleSwitch,
  mdiToilet,
  mdiTree,
  mdiTumbleDryer,
  mdiUsbPort,
  mdiVacuum,
  mdiWallSconce,
  mdiWashingMachine,
  mdiWaterBoiler,
  mdiWaterOutline,
  mdiWaterPump,
  mdiWeatherNight,
  mdiWifi,
  mdiWindowShutter,
  mdiWrench,
} from "@mdi/js";

/**
 * Custom 24x24 vector paths (filled, nonzero winding rule) for French modular
 * electrical panel symbols and appliances not covered directly by MDI.
 */
const CUSTOM_PATHS = {
  /** IEC 60617 circuit breaker: vertical line, X contact, angled switch blade. */
  disjoncteur:
    "M11 2H13V7.5H11V2Z" +
    "M11 16H13V22H11V16Z" +
    "M10.1 5.1L14.9 9.9L13.5 11.3L8.7 6.5L10.1 5.1Z" +
    "M13.5 5.1L14.9 6.5L10.1 11.3L8.7 9.9L13.5 5.1Z" +
    "M11.1 16.5L6.8 9L8.5 8L12.8 15.5L11.1 16.5Z",

  /** IEC residual-current switch (interrupteur différentiel): switch + toroid ring. */
  "interrupteur-differentiel":
    "M11 2H13V8H11V2Z" +
    "M9 7H15V9H9V7Z" +
    "M11.1 15L7 8.2L8.7 7.2L12.8 14L11.1 15Z" +
    "M11 14H13V22H11V14Z" +
    "M12 15.2C15.9 15.2 19 16.5 19 18.2C19 19.9 15.9 21.2 12 21.2C8.1 21.2 5 19.9 5 18.2C5 16.5 8.1 15.2 12 15.2Z" +
    "M12 16.8C9.2 16.8 6.8 17.5 6.8 18.2C6.8 18.9 9.2 19.6 12 19.6C14.8 19.6 17.2 18.9 17.2 18.2C17.2 17.5 14.8 16.8 12 16.8Z",

  /** IEC surge protector (parafoudre): lightning arrow down to earth bars. */
  parafoudre:
    "M13 2L7.5 11H11.5L10.2 16.5L16.5 8.5H12.5L13 2Z" +
    "M11 15H13V17.2H11V15Z" +
    "M6.5 17.2H17.5V19H6.5V17.2Z" +
    "M8.5 19.8H15.5V21.4H8.5V19.8Z" +
    "M10.5 22.2H13.5V23.5H10.5V22.2Z",

  /** Electric / ceramic cooktop (plaque de cuisson): MDI-style solid plate with 4 burner rings. */
  "plaque-cuisson":
    "M4 3H20C21.1 3 22 3.9 22 5V19C22 20.1 21.1 21 20 21H4C2.9 21 2 20.1 2 19V5C2 3.9 2.9 3 4 3Z" +
    "M7.5 4.8C5.73 4.8 4.3 6.23 4.3 8C4.3 9.77 5.73 11.2 7.5 11.2C9.27 11.2 10.7 9.77 10.7 8C10.7 6.23 9.27 4.8 7.5 4.8Z" +
    "M7.5 6.5C8.33 6.5 9 7.17 9 8C9 8.83 8.33 9.5 7.5 9.5C6.67 9.5 6 8.83 6 8C6 7.17 6.67 6.5 7.5 6.5Z" +
    "M16.5 5.5C15.12 5.5 14 6.62 14 8C14 9.38 15.12 10.5 16.5 10.5C17.88 10.5 19 9.38 19 8C19 6.62 17.88 5.5 16.5 5.5Z" +
    "M16.5 7C17.05 7 17.5 7.45 17.5 8C17.5 8.55 17.05 9 16.5 9C15.95 9 15.5 8.55 15.5 8C15.5 7.45 15.95 7 16.5 7Z" +
    "M7.5 13.5C6.12 13.5 5 14.62 5 16C5 17.38 6.12 18.5 7.5 18.5C8.88 18.5 10 17.38 10 16C10 14.62 8.88 13.5 7.5 13.5Z" +
    "M7.5 15C8.05 15 8.5 15.45 8.5 16C8.5 16.55 8.05 17 7.5 17C6.95 17 6.5 16.55 6.5 16C6.5 15.45 6.95 15 7.5 15Z" +
    "M16.5 12.8C14.73 12.8 13.3 14.23 13.3 16C13.3 17.77 14.73 19.2 16.5 19.2C18.27 19.2 19.7 17.77 19.7 16C19.7 14.23 18.27 12.8 16.5 12.8Z" +
    "M16.5 14.5C17.33 14.5 18 15.17 18 16C18 16.83 17.33 17.5 16.5 17.5C15.67 17.5 15 16.83 15 16C15 15.17 15.67 14.5 16.5 14.5Z",

  /** Built-in oven (four): outer frame, control knobs, oven door window. */
  four:
    "M4 3H20C20.6 3 21 3.4 21 4V20C21 20.6 20.6 21 20 21H4C3.4 21 3 20.6 3 20V4C3 3.4 3.4 3 4 3Z" +
    "M5 5V8H19V5H5Z" +
    "M5 10V19H19V10H5Z" +
    "M7 5.5C7.6 5.5 8 5.9 8 6.5C8 7.1 7.6 7.5 7 7.5C6.4 7.5 6 7.1 6 6.5C6 5.9 6.4 5.5 7 5.5Z" +
    "M12 5.5C12.6 5.5 13 5.9 13 6.5C13 7.1 12.6 7.5 12 7.5C11.4 7.5 11 7.1 11 6.5C11 5.9 11.4 5.5 12 5.5Z" +
    "M17 5.5C17.6 5.5 18 5.9 18 6.5C18 7.1 17.6 7.5 17 7.5C16.4 7.5 16 7.1 16 6.5C16 5.9 16.4 5.5 17 5.5Z" +
    "M7 11.5H17V12.8H7V11.5Z" +
    "M7 14H17V17.5H7V14Z",

  /** Kitchen extractor hood (hotte): chimney, canopy, rising air lines. */
  hotte:
    "M9 2H15V8L21 13.5V16H3V13.5L9 8V2Z" +
    "M7 18H9V22H7V18Z" +
    "M11 17.5H13V22H11V17.5Z" +
    "M15 18H17V22H15V18Z",

  /** Ladder towel warmer (sèche-serviettes): 2 vertical rails + 4 rungs. */
  "seche-serviette":
    "M5 3H7V21H5V3Z" +
    "M17 3H19V21H17V3Z" +
    "M7 5H17V7H7V5Z" +
    "M7 9.3H17V11.3H7V9.3Z" +
    "M7 13.6H17V15.6H7V13.6Z" +
    "M7 17.9H17V19.9H7V17.9Z",

  /** Outdoor AC condenser unit (unité extérieure clim): MDI-style casing, feet, 3-blade fan, louvers. */
  "clim-exterieure":
    "M4 4H20C21.1 4 22 4.9 22 6V16C22 17.1 21.1 18 20 18V20H17V18H7V20H4V18C2.9 18 2 17.1 2 16V6C2 4.9 2.9 4 4 4Z" +
    "M8.8 6.2C6.15 6.2 4 8.35 4 11C4 13.65 6.15 15.8 8.8 15.8C11.45 15.8 13.6 13.65 13.6 11C13.6 8.35 11.45 6.2 8.8 6.2Z" +
    "M8.8 9.54C9.61 9.54 10.26 10.19 10.26 11C10.26 11.81 9.61 12.46 8.8 12.46C7.99 12.46 7.34 11.81 7.34 11C7.34 10.19 7.99 9.54 8.8 9.54Z" +
    "M8.8 10.05C8.41 7.06 9.89 6.75 10.71 7.88L9.41 10.28Z" +
    "M9.62 11.47C12.41 12.63 11.94 14.06 10.54 14.21L9.12 11.89Z" +
    "M7.98 11.47C5.59 13.31 4.58 12.19 5.15 10.9L7.87 10.83Z" +
    "M15.5 7V8.5H20V7H15.5Z" +
    "M15.5 10.25V11.75H20V10.25H15.5Z" +
    "M15.5 13.5V15H20V13.5H15.5Z",
} as const;

export const ICON_CATEGORIES = [
  { id: "protections", label: "Protections & Tableau" },
  { id: "eclairage-prises", label: "Éclairage & Prises" },
  { id: "cuisine", label: "Cuisine & Électroménager" },
  { id: "chauffage-eau", label: "Chauffage, Clim & Eau" },
  { id: "exterieur-energie", label: "Extérieur, Accès & Énergie" },
  { id: "reseau-securite", label: "Réseau, Multimédia & Sécurité" },
  { id: "pieces-divers", label: "Pièces & Usages" },
] as const;

export type IconCategoryId = (typeof ICON_CATEGORIES)[number]["id"];

export interface IconEntry {
  readonly id: IconName;
  readonly label: string;
  readonly category: IconCategoryId;
  readonly path: string;
}

const RAW_CATALOG = [
  // --- Protections & Tableau ---
  {
    id: "interrupteur-differentiel",
    label: "Interrupteur différentiel",
    category: "protections",
    path: CUSTOM_PATHS["interrupteur-differentiel"],
  },
  {
    id: "disjoncteur",
    label: "Disjoncteur",
    category: "protections",
    path: CUSTOM_PATHS.disjoncteur,
  },
  {
    id: "parafoudre",
    label: "Parafoudre",
    category: "protections",
    path: CUSTOM_PATHS.parafoudre,
  },
  {
    id: "sectionneur",
    label: "Interrupteur sectionneur",
    category: "protections",
    path: mdiElectricSwitch,
  },
  {
    id: "fusible",
    label: "Fusible",
    category: "protections",
    path: mdiFuse,
  },
  {
    id: "telerupteur",
    label: "Télérupteur",
    category: "protections",
    path: mdiToggleSwitch,
  },
  {
    id: "contacteur-hphc",
    label: "Contacteur HP/HC",
    category: "protections",
    path: mdiSunClock,
  },
  {
    id: "contacteur-jour-nuit",
    label: "Contacteur jour/nuit",
    category: "protections",
    path: mdiThemeLightDark,
  },
  {
    id: "contacteur-jour-nuit2",
    label: "Contacteur nuit",
    category: "protections",
    path: mdiWeatherNight,
  },
  {
    id: "horloge",
    label: "Horloge programmable",
    category: "protections",
    path: mdiClockTimeFourOutline,
  },
  {
    id: "minuterie",
    label: "Minuterie",
    category: "protections",
    path: mdiTimerOutline,
  },
  {
    id: "compteur",
    label: "Compteur / Sous-compteur",
    category: "protections",
    path: mdiMeterElectric,
  },
  {
    id: "delesteur",
    label: "Délesteur / Gestionnaire",
    category: "protections",
    path: mdiFlashAlert,
  },
  {
    id: "empty",
    label: "Obturateur / Réserve",
    category: "protections",
    path: mdiCheckboxBlankOutline,
  },
  {
    id: "none",
    label: "Aucune icône",
    category: "protections",
    path: "",
  },

  // --- Éclairage & Prises ---
  {
    id: "eclairage",
    label: "Éclairage",
    category: "eclairage-prises",
    path: mdiLightbulb,
  },
  {
    id: "plafonnier",
    label: "Plafonnier",
    category: "eclairage-prises",
    path: mdiCeilingLight,
  },
  {
    id: "spot",
    label: "Spots encastrés",
    category: "eclairage-prises",
    path: mdiLightbulbSpot,
  },
  {
    id: "applique",
    label: "Applique murale",
    category: "eclairage-prises",
    path: mdiWallSconce,
  },
  {
    id: "lampe",
    label: "Lampe / Prise commandée",
    category: "eclairage-prises",
    path: mdiLamp,
  },
  {
    id: "eclairage-exterieur",
    label: "Éclairage extérieur",
    category: "eclairage-prises",
    path: mdiOutdoorLamp,
  },
  {
    id: "prise",
    label: "Prise de courant",
    category: "eclairage-prises",
    path: mdiPowerPlug,
  },
  {
    id: "prise-terre",
    label: "Prise avec terre",
    category: "eclairage-prises",
    path: mdiPowerSocketFr,
  },
  {
    id: "prise-eu",
    label: "Prise européenne",
    category: "eclairage-prises",
    path: mdiPowerSocketEu,
  },
  {
    id: "prise-usb",
    label: "Prise USB",
    category: "eclairage-prises",
    path: mdiUsbPort,
  },
  {
    id: "alimentation",
    label: "Alimentation générale",
    category: "eclairage-prises",
    path: mdiPowerStandby,
  },

  // --- Cuisine & Électroménager ---
  {
    id: "plaque-cuisson",
    label: "Plaque de cuisson",
    category: "cuisine",
    path: CUSTOM_PATHS["plaque-cuisson"],
  },
  {
    id: "plaque-induction",
    label: "Plaque induction",
    category: "cuisine",
    path: mdiInduction,
  },
  {
    id: "cuisiniere",
    label: "Cuisinière",
    category: "cuisine",
    path: mdiStove,
  },
  {
    id: "four",
    label: "Four",
    category: "cuisine",
    path: CUSTOM_PATHS.four,
  },
  {
    id: "micro-ondes",
    label: "Micro-ondes",
    category: "cuisine",
    path: mdiMicrowave,
  },
  {
    id: "hotte",
    label: "Hotte",
    category: "cuisine",
    path: CUSTOM_PATHS.hotte,
  },
  {
    id: "refrigerateur",
    label: "Réfrigérateur",
    category: "cuisine",
    path: mdiFridge,
  },
  {
    id: "refrigerateur2",
    label: "Réfrigérateur (variante)",
    category: "cuisine",
    path: mdiFridgeOutline,
  },
  {
    id: "congelateur",
    label: "Congélateur",
    category: "cuisine",
    path: mdiSnowflake,
  },
  {
    id: "lave-vaisselle",
    label: "Lave-vaisselle",
    category: "cuisine",
    path: mdiDishwasher,
  },
  {
    id: "lave-linge",
    label: "Lave-linge",
    category: "cuisine",
    path: mdiWashingMachine,
  },
  {
    id: "seche-linge",
    label: "Sèche-linge",
    category: "cuisine",
    path: mdiTumbleDryer,
  },
  {
    id: "cafetiere",
    label: "Cafetière / Petit électro.",
    category: "cuisine",
    path: mdiCoffeeMaker,
  },
  {
    id: "cave-a-vin",
    label: "Cave à vin",
    category: "cuisine",
    path: mdiBottleWine,
  },

  // --- Chauffage, Clim & Eau ---
  {
    id: "radiateur",
    label: "Radiateur / Convecteur",
    category: "chauffage-eau",
    path: mdiRadiator,
  },
  {
    id: "seche-serviette",
    label: "Sèche-serviettes",
    category: "chauffage-eau",
    path: CUSTOM_PATHS["seche-serviette"],
  },
  {
    id: "plancher-chauffant",
    label: "Plancher chauffant",
    category: "chauffage-eau",
    path: mdiHeatingCoil,
  },
  {
    id: "chaudiere",
    label: "Chaudière",
    category: "chauffage-eau",
    path: mdiFire,
  },
  {
    id: "poele",
    label: "Poêle / Cheminée",
    category: "chauffage-eau",
    path: mdiFireplace,
  },
  {
    id: "chauffe-eau",
    label: "Chauffe-eau",
    category: "chauffage-eau",
    path: mdiWaterBoiler,
  },
  {
    id: "pompe-a-chaleur",
    label: "Pompe à chaleur (PAC)",
    category: "chauffage-eau",
    path: mdiHeatPump,
  },
  {
    id: "climatiseur",
    label: "Climatiseur",
    category: "chauffage-eau",
    path: mdiAirConditioner,
  },
  {
    id: "clim-exterieure",
    label: "Unité extérieure clim",
    category: "chauffage-eau",
    path: CUSTOM_PATHS["clim-exterieure"],
  },
  {
    id: "vmc",
    label: "VMC",
    category: "chauffage-eau",
    path: mdiFan,
  },
  {
    id: "hvac",
    label: "Chauffage / Clim (HVAC)",
    category: "chauffage-eau",
    path: mdiHvac,
  },
  {
    id: "thermostat",
    label: "Thermostat / Fil pilote",
    category: "chauffage-eau",
    path: mdiThermostat,
  },
  {
    id: "pompe-eau",
    label: "Pompe de relevage / Eau",
    category: "chauffage-eau",
    path: mdiWaterPump,
  },
  {
    id: "adoucisseur",
    label: "Adoucisseur d'eau",
    category: "chauffage-eau",
    path: mdiWaterOutline,
  },
  {
    id: "extracteur",
    label: "Purificateur / Extracteur",
    category: "chauffage-eau",
    path: mdiAirPurifier,
  },

  // --- Extérieur, Accès & Énergie ---
  {
    id: "volets",
    label: "Volets roulants",
    category: "exterieur-energie",
    path: mdiWindowShutter,
  },
  {
    id: "stores",
    label: "Stores intérieurs",
    category: "exterieur-energie",
    path: mdiBlindsHorizontal,
  },
  {
    id: "store-banne",
    label: "Store banne / Pergola",
    category: "exterieur-energie",
    path: mdiAwning,
  },
  {
    id: "portail",
    label: "Portail électrique",
    category: "exterieur-energie",
    path: mdiGate,
  },
  {
    id: "porte-garage",
    label: "Porte de garage",
    category: "exterieur-energie",
    path: mdiGarage,
  },
  {
    id: "chargeur-voiture",
    label: "Chargeur voiture (IRVE)",
    category: "exterieur-energie",
    path: mdiEvStation,
  },
  {
    id: "piscine",
    label: "Piscine",
    category: "exterieur-energie",
    path: mdiPool,
  },
  {
    id: "spa",
    label: "Spa / Jacuzzi",
    category: "exterieur-energie",
    path: mdiHotTub,
  },
  {
    id: "arrosage",
    label: "Arrosage automatique",
    category: "exterieur-energie",
    path: mdiSprinklerVariant,
  },
  {
    id: "jardin",
    label: "Jardin / Extérieur",
    category: "exterieur-energie",
    path: mdiTree,
  },
  {
    id: "abri-jardin",
    label: "Abri de jardin / Cabanon",
    category: "exterieur-energie",
    path: mdiBarn,
  },
  {
    id: "robot-tondeuse",
    label: "Robot tondeuse",
    category: "exterieur-energie",
    path: mdiRobotMower,
  },
  {
    id: "solaire",
    label: "Panneaux solaires",
    category: "exterieur-energie",
    path: mdiSolarPowerVariant,
  },
  {
    id: "batterie",
    label: "Batterie / Onduleur",
    category: "exterieur-energie",
    path: mdiBatteryCharging,
  },
  {
    id: "groupe-electrogene",
    label: "Groupe électrogène",
    category: "exterieur-energie",
    path: mdiGeneratorPortable,
  },

  // --- Réseau, Multimédia & Sécurité ---
  {
    id: "smart-home",
    label: "Domotique / Smart Home",
    category: "reseau-securite",
    path: mdiHomeAutomation,
  },
  {
    id: "box-internet",
    label: "Box internet / Routeur",
    category: "reseau-securite",
    path: mdiRouterWireless,
  },
  {
    id: "wifi",
    label: "Wi-Fi / Point d'accès",
    category: "reseau-securite",
    path: mdiWifi,
  },
  {
    id: "reseau",
    label: "Baie de brassage / RJ45",
    category: "reseau-securite",
    path: mdiEthernet,
  },
  {
    id: "serveur",
    label: "Serveur / NAS",
    category: "reseau-securite",
    path: mdiServer,
  },
  {
    id: "tv",
    label: "Télévision / Multimédia",
    category: "reseau-securite",
    path: mdiTelevision,
  },
  {
    id: "antenne",
    label: "Antenne / Parabole",
    category: "reseau-securite",
    path: mdiSatelliteVariant,
  },
  {
    id: "sonnerie",
    label: "Sonnerie / Carillon",
    category: "reseau-securite",
    path: mdiBell,
  },
  {
    id: "interphone",
    label: "Interphone",
    category: "reseau-securite",
    path: mdiDoorbell,
  },
  {
    id: "visiophone",
    label: "Visiophone",
    category: "reseau-securite",
    path: mdiDoorbellVideo,
  },
  {
    id: "alarme",
    label: "Alarme",
    category: "reseau-securite",
    path: mdiAlarmPanel,
  },
  {
    id: "camera",
    label: "Caméra / Vidéosurveillance",
    category: "reseau-securite",
    path: mdiCctv,
  },
  {
    id: "detecteur-fumee",
    label: "Détecteur de fumée",
    category: "reseau-securite",
    path: mdiSmokeDetectorVariant,
  },

  // --- Pièces & Usages ---
  {
    id: "salon",
    label: "Salon / Séjour",
    category: "pieces-divers",
    path: mdiSofa,
  },
  {
    id: "chambre",
    label: "Chambre",
    category: "pieces-divers",
    path: mdiBed,
  },
  {
    id: "bureau",
    label: "Bureau",
    category: "pieces-divers",
    path: mdiDesk,
  },
  {
    id: "salle-de-bain",
    label: "Salle de bain / Douche",
    category: "pieces-divers",
    path: mdiShower,
  },
  {
    id: "baignoire",
    label: "Baignoire / Balnéo",
    category: "pieces-divers",
    path: mdiBathtub,
  },
  {
    id: "wc",
    label: "WC / Toilettes",
    category: "pieces-divers",
    path: mdiToilet,
  },
  {
    id: "escalier",
    label: "Escalier / Couloir",
    category: "pieces-divers",
    path: mdiStairs,
  },
  {
    id: "atelier",
    label: "Atelier / Bricolage",
    category: "pieces-divers",
    path: mdiWrench,
  },
  {
    id: "aspirateur",
    label: "Aspirateur centralisé",
    category: "pieces-divers",
    path: mdiVacuum,
  },
  {
    id: "ascenseur",
    label: "Ascenseur / Monte-escalier",
    category: "pieces-divers",
    path: mdiElevator,
  },
  {
    id: "ordinateur",
    label: "Informatique / PC",
    category: "pieces-divers",
    path: mdiDesktopClassic,
  },
] as const;

export type IconName = (typeof RAW_CATALOG)[number]["id"];

export const ICON_CATALOG: readonly IconEntry[] = RAW_CATALOG;

export const AVAILABLE_ICONS: readonly IconName[] = [
  ...RAW_CATALOG.map((e) => e.id),
].sort() as IconName[];

const AVAILABLE_ICON_SET: ReadonlySet<string> = new Set(AVAILABLE_ICONS);

export const ICON_PATHS: Readonly<Record<IconName, string>> = Object.fromEntries(
  RAW_CATALOG.map((e) => [e.id, e.path]),
) as Record<IconName, string>;

export const ICON_META: Readonly<Record<IconName, IconEntry>> = Object.fromEntries(
  RAW_CATALOG.map((e) => [e.id, e]),
) as Record<IconName, IconEntry>;

/** Return the 24x24 SVG path data for an icon stem (empty string for `none`). */
export function getIconPath(stem: IconName): string {
  return ICON_PATHS[stem];
}

/**
 * Human-readable French names whose normalised form differs from the file stem.
 * Anything that already normalises to a stem (Éclairage -> eclairage, Chaudière
 * -> chaudiere, ...) needs no entry here.
 */
export const ALIASES: Readonly<Record<string, IconName>> = {
  // Protections & tableau
  differentiel: "interrupteur-differentiel",
  "inter-differentiel": "interrupteur-differentiel",
  "disjoncteur-differentiel": "interrupteur-differentiel",
  id: "interrupteur-differentiel",
  "interrupteur-sectionneur": "sectionneur",
  "porte-fusible": "fusible",
  "contacteur-hp-hc": "contacteur-hphc",
  "contacteur-heures-creuses": "contacteur-hphc",
  "heures-creuses": "contacteur-hphc",
  "horloge-programmable": "horloge",
  "sous-compteur": "compteur",
  linky: "compteur",
  "gestionnaire-d-energie": "delesteur",
  "gestionnaire-energie": "delesteur",
  obturateur: "empty",
  reserve: "empty",
  vide: "none",
  libre: "none",
  aucun: "none",

  // Éclairage & prises
  lumiere: "eclairage",
  spots: "spot",
  "applique-murale": "applique",
  "prise-commandee": "lampe",
  "lumiere-exterieure": "eclairage-exterieur",
  "prise-de-courant": "prise",
  "prise-20a": "prise",
  "prise-16a": "prise",
  "prise-de-terre": "prise-terre",
  "prise-avec-terre": "prise-terre",
  "prise-modulaire": "prise-terre",
  usb: "prise-usb",

  // Cuisine & électroménager
  "plaque-de-cuisson": "plaque-cuisson",
  plaques: "plaque-cuisson",
  "plaque-electrique": "plaque-cuisson",
  "plaques-electriques": "plaque-cuisson",
  "table-de-cuisson": "plaque-cuisson",
  vitroceramique: "plaque-cuisson",
  gaziniere: "cuisiniere",
  induction: "plaque-induction",
  frigo: "refrigerateur",
  congelo: "congelateur",
  "hotte-aspirante": "hotte",
  "machine-a-laver": "lave-linge",
  "cave-vin": "cave-a-vin",

  // Chauffage, clim & eau
  chauffage: "radiateur",
  convecteur: "radiateur",
  "seche-serviettes": "seche-serviette",
  "chauffage-au-sol": "plancher-chauffant",
  "eau-chaude": "chauffe-eau",
  "ballon-d-eau-chaude": "chauffe-eau",
  cumulus: "chauffe-eau",
  pac: "pompe-a-chaleur",
  clim: "climatiseur",
  climatisation: "climatiseur",
  "unite-exterieure": "clim-exterieure",
  "groupe-exterieur": "clim-exterieure",
  "climatiseur-exterieur": "clim-exterieure",
  split: "clim-exterieure",
  condenseur: "clim-exterieure",
  ventilation: "vmc",
  "fil-pilote": "thermostat",
  "poele-a-granules": "poele",
  "poele-a-bois": "poele",
  cheminee: "poele",
  "pompe-de-relevage": "pompe-eau",
  surpresseur: "pompe-eau",
  "adoucisseur-d-eau": "adoucisseur",
  purificateur: "extracteur",

  // Extérieur, accès & énergie
  "volet-roulant": "volets",
  "volets-roulants": "volets",
  store: "stores",
  pergola: "store-banne",
  "portail-electrique": "portail",
  garage: "porte-garage",
  "chargeur-de-voiture": "chargeur-voiture",
  "chargeur-vehicule-electrique": "chargeur-voiture",
  irve: "chargeur-voiture",
  wallbox: "chargeur-voiture",
  "borne-recharge": "chargeur-voiture",
  jacuzzi: "spa",
  "arrosage-automatique": "arrosage",
  exterieur: "jardin",
  cabanon: "abri-jardin",
  dependance: "abri-jardin",
  tondeuse: "robot-tondeuse",
  "panneaux-solaires": "solaire",
  "panneau-solaire": "solaire",
  photovoltaique: "solaire",
  pv: "solaire",
  onduleur: "batterie",
  generateur: "groupe-electrogene",

  // Réseau, multimédia & sécurité
  domotique: "smart-home",
  box: "box-internet",
  routeur: "box-internet",
  internet: "box-internet",
  rj45: "reseau",
  "baie-de-brassage": "reseau",
  ethernet: "reseau",
  nas: "serveur",
  television: "tv",
  tele: "tv",
  multimedia: "tv",
  parabole: "antenne",
  sonnette: "sonnerie",
  carillon: "sonnerie",
  "sonnette-video": "visiophone",
  videosurveillance: "camera",
  "detecteur-de-fumee": "detecteur-fumee",
  incendie: "detecteur-fumee",

  // Pièces & usages
  sejour: "salon",
  douche: "salle-de-bain",
  sdb: "salle-de-bain",
  balneo: "baignoire",
  toilettes: "wc",
  couloir: "escalier",
  bricolage: "atelier",
  "aspirateur-centralise": "aspirateur",
  "monte-escalier": "ascenseur",
  pc: "ordinateur",
  informatique: "ordinateur",
};

/**
 * Normalise a name for icon lookup:
 * 'Interrupteur différentiel' -> 'interrupteur-differentiel'
 */
export function normalize(value: string): string {
  const stripped = value.normalize("NFD").replace(/\p{Mn}/gu, "");
  return stripped
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Map an icon name or a French appliance name to an icon stem. */
export function resolveIcon(value: string): IconName | null {
  const normalized = normalize(value);
  const key = ALIASES[normalized] ?? normalized;
  return AVAILABLE_ICON_SET.has(key) ? (key as IconName) : null;
}

/**
 * Ratcliff/Obershelp similarity ratio (matching Python's difflib.SequenceMatcher),
 * used to suggest close icon names on typos.
 */
function sequenceRatio(a: string, b: string): number {
  const total = a.length + b.length;
  if (total === 0) return 1;

  function matchingChars(
    aStart: number,
    aEnd: number,
    bStart: number,
    bEnd: number,
  ): number {
    let bestLen = 0;
    let bestA = aStart;
    let bestB = bStart;

    for (let i = aStart; i < aEnd; i++) {
      for (let j = bStart; j < bEnd; j++) {
        let len = 0;
        while (
          i + len < aEnd &&
          j + len < bEnd &&
          a[i + len] === b[j + len]
        ) {
          len++;
        }
        if (len > bestLen) {
          bestLen = len;
          bestA = i;
          bestB = j;
        }
      }
    }

    if (bestLen === 0) return 0;

    let count = bestLen;
    if (bestA > aStart && bestB > bStart) {
      count += matchingChars(aStart, bestA, bStart, bestB);
    }
    if (bestA + bestLen < aEnd && bestB + bestLen < bEnd) {
      count += matchingChars(bestA + bestLen, aEnd, bestB + bestLen, bEnd);
    }
    return count;
  }

  return (2 * matchingChars(0, a.length, 0, b.length)) / total;
}

/** Return up to `maxResults` icon/alias names close to `word`. */
export function closeIconMatches(
  word: string,
  maxResults = 3,
  cutoff = 0.6,
): string[] {
  const target = normalize(word);
  const candidates = [...AVAILABLE_ICONS, ...Object.keys(ALIASES)];
  const scored: Array<{ name: string; score: number }> = [];

  for (const name of candidates) {
    const score = sequenceRatio(target, name);
    if (score >= cutoff) {
      scored.push({ name, score });
    }
  }

  scored.sort((x, y) => y.score - x.score);
  return scored.slice(0, maxResults).map((entry) => entry.name);
}

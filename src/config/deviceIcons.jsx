import { 
  Lightbulb, // Para focos/leds
  Fan, // Para abanicos
  Zap, // Subestacion/Acometida
  Plug2, // Contactos
  SolarPanel,
  Columns3Cog,
  Spotlight,
  LampWallDown,
  TowerControl,
} from "lucide-react";

// Usamos las llaves exactas de tu deviceSchemas.js
export const DEVICE_ICONS = {
  luminaria_fluorescente_2x32: Lightbulb,
  luminaria_led: Lightbulb,
  luminaria_spot: Spotlight,
  luminaria_bracket: Lightbulb,
  luminaria_abanico: Fan,
  esfera_suburbana_reflector: LampWallDown,
  planta_emergencia: TowerControl,
  subestacion: TowerControl,
  acometida: Zap,
  contacto_apagador: Plug2,
  tablero: Columns3Cog,
  fotocelda: SolarPanel,
};
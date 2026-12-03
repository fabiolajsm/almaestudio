"use client";

import { ADDRESS_MAX_LENGTH, MAPS_URL_MAX_LENGTH } from "@/app/constants";
import type { LocationEditorProps, LocationSettings } from "../types";
import styles from "../page.module.css";

export default function LocationEditor({
  location,
  onChange,
}: LocationEditorProps) {
  function updateField(field: keyof LocationSettings, value: string) {
    onChange({
      ...location,
      [field]: value,
    });
  }

  return (
    <section className={styles.settingsSection}>
      <h2 className={styles.optionSelectedTitle}>Ubicación</h2>
      <p className={styles.optionSelectedDescription}>
        Editá el texto de la dirección y el enlace que se usa para el mapa y
        las reseñas de Google Maps.
      </p>
      <div className={`surface-card ${styles.serviceCard}`}>
        <label>
          Dirección
          <input
            type="text"
            maxLength={ADDRESS_MAX_LENGTH}
            placeholder="Av. Santa Fe 1234, Palermo, CABA"
            value={location?.addressText ?? ""}
            onChange={(event) =>
              updateField("addressText", event.currentTarget.value)
            }
          />
        </label>
        <label>
          Enlace de Google Maps
          <input
            type="url"
            maxLength={MAPS_URL_MAX_LENGTH}
            placeholder="https://www.google.com/maps/embed?..."
            value={location?.mapsUrl ?? ""}
            onChange={(event) =>
              updateField("mapsUrl", event.currentTarget.value)
            }
          />
        </label>
      </div>
    </section>
  );
}

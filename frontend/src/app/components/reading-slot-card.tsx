import type { FormEvent } from 'react';
import styles from '../app.module.css';
import type { Reading, ReadingSlot } from '../services/api-client';

interface ReadingSlotCardProps {
  slot: { id: ReadingSlot; label: string };
  reading?: Reading;
  editing: boolean;
  value: string;
  busy: boolean;
  dateIsFuture: boolean;
  onEdit: () => void;
  onValueChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onInvalidValue: (isMissing: boolean) => void;
  onCancel: () => void;
  onDelete: (reading: Reading) => void;
}

export function ReadingSlotCard({
  slot,
  reading,
  editing,
  value,
  busy,
  dateIsFuture,
  onEdit,
  onValueChange,
  onSubmit,
  onInvalidValue,
  onCancel,
  onDelete,
}: ReadingSlotCardProps) {
  return (
    <article className={styles.slotCard}>
      <div className={styles.slotHeader}>
        <div>
          <h3>{slot.label}</h3>
          {reading ? (
            <p className={styles.readingValue}>
              {reading.value} <span>mg/dL</span>
            </p>
          ) : (
            <p className={styles.noReading}>No reading yet</p>
          )}
        </div>
        <span
          className={reading ? styles.slotDotFilled : styles.slotDot}
          aria-hidden="true"
        />
      </div>

      {editing ? (
        <form className={styles.inlineForm} onSubmit={onSubmit}>
          <label htmlFor={`value-${slot.id}`}>Glucose value (mg/dL)</label>
          <input
            autoFocus
            id={`value-${slot.id}`}
            inputMode="numeric"
            max="600"
            min="40"
            onChange={(event) => onValueChange(event.target.value)}
            onInvalid={(event) => {
              event.preventDefault();
              onInvalidValue(event.currentTarget.validity.valueMissing);
            }}
            placeholder="e.g. 110"
            required
            step="1"
            type="number"
            value={value}
          />
          <div className={styles.formActions}>
            <button
              className={styles.primaryButton}
              disabled={busy}
              type="submit"
            >
              {reading ? 'Save changes' : 'Save reading'}
            </button>
            <button
              className={styles.textButton}
              onClick={onCancel}
              type="button"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className={styles.slotActions}>
          <button
            className={reading ? styles.secondaryButton : styles.primaryButton}
            disabled={busy || dateIsFuture}
            onClick={onEdit}
            type="button"
          >
            {reading ? 'Edit' : 'Add reading'}
          </button>
          {reading && (
            <button
              className={styles.deleteButton}
              disabled={busy}
              onClick={() => onDelete(reading)}
              type="button"
            >
              Delete
            </button>
          )}
        </div>
      )}
    </article>
  );
}

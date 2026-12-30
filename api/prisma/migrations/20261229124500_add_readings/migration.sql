CREATE TYPE "ReadingSlot" AS ENUM (
    'fasting',
    'after_breakfast',
    'after_lunch',
    'after_dinner'
);

CREATE TABLE "readings" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "slot" "ReadingSlot" NOT NULL,
    "value" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "readings_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "readings_value_range_check" CHECK ("value" >= 40 AND "value" <= 600),
    CONSTRAINT "readings_user_id_fkey" FOREIGN KEY ("user_id")
        REFERENCES "users"("id")
        ON DELETE RESTRICT
        ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "readings_user_id_date_slot_key"
    ON "readings"("user_id", "date", "slot");

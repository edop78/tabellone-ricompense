-- Aggiunge la tipologia di premio (settimanale, mensile o salvadanaio)

ALTER TABLE rewards ADD COLUMN period TEXT NOT NULL DEFAULT 'salvadanaio';

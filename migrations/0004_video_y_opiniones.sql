ALTER TABLE productos ADD COLUMN video TEXT NOT NULL DEFAULT '';

CREATE TABLE opiniones (
  id TEXT PRIMARY KEY,
  producto TEXT NOT NULL REFERENCES productos(slug),
  nombre TEXT NOT NULL,
  estrellas INTEGER NOT NULL CHECK (estrellas BETWEEN 1 AND 5),
  texto TEXT NOT NULL,
  foto TEXT NOT NULL DEFAULT '',
  -- Nada se muestra en la tienda hasta que se apruebe en el panel.
  publicada INTEGER NOT NULL DEFAULT 0,
  creado TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX opiniones_producto ON opiniones(producto, publicada, creado DESC);

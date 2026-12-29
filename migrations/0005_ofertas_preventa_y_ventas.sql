ALTER TABLE productos ADD COLUMN preventa TEXT NOT NULL DEFAULT '';
ALTER TABLE productos ADD COLUMN suavidad INTEGER CHECK (suavidad BETWEEN 1 AND 4);
-- Lo que cuesta cada unidad a la tienda. Solo se lee desde el panel.
ALTER TABLE productos ADD COLUMN costo INTEGER CHECK (costo >= 0);
ALTER TABLE variantes ADD COLUMN precio_antes INTEGER CHECK (precio_antes > 0);

CREATE TABLE ventas_fuera (
  id INTEGER PRIMARY KEY,
  producto TEXT NOT NULL,
  cantidad INTEGER NOT NULL CHECK (cantidad > 0),
  precio INTEGER,
  creado TEXT NOT NULL
);
CREATE INDEX ventas_fuera_creado ON ventas_fuera(creado);

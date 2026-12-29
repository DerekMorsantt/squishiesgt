-- Cuánto mide el producto, en milímetros. NULL = no se muestra.
ALTER TABLE productos ADD COLUMN tamano INTEGER CHECK (tamano > 0);

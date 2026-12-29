CREATE TABLE productos (
  slug TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,
  descripcion TEXT NOT NULL,
  categoria TEXT NOT NULL,
  tipos TEXT NOT NULL DEFAULT '[]',
  edad TEXT NOT NULL DEFAULT '',
  aviso TEXT NOT NULL DEFAULT '',
  portada TEXT NOT NULL,
  destacado INTEGER NOT NULL DEFAULT 0,
  nuevo INTEGER NOT NULL DEFAULT 0,
  activo INTEGER NOT NULL DEFAULT 1,
  -- Total compartido entre colores. NULL = cada color lleva su propia cuenta.
  existencias_totales INTEGER CHECK (existencias_totales >= 0),
  creado TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE variantes (
  id TEXT PRIMARY KEY,
  producto TEXT NOT NULL REFERENCES productos(slug),
  nombre TEXT NOT NULL DEFAULT '',
  precio INTEGER CHECK (precio > 0),
  existencias INTEGER NOT NULL CHECK (existencias >= 0),
  fotos TEXT NOT NULL,
  orden INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX variantes_producto ON variantes(producto, orden);

CREATE TABLE pedidos (
  referencia TEXT PRIMARY KEY,
  clave TEXT NOT NULL UNIQUE,
  creado TEXT NOT NULL,
  estado TEXT NOT NULL,
  entrega TEXT NOT NULL,
  metodo TEXT NOT NULL,
  datos TEXT NOT NULL,
  lineas TEXT NOT NULL,
  subtotal INTEGER NOT NULL CHECK (subtotal >= 0),
  envio INTEGER CHECK (envio >= 0),
  guia TEXT NOT NULL DEFAULT '',
  comprobante TEXT,
  comprobante_archivo TEXT
);
CREATE INDEX pedidos_creado ON pedidos(creado DESC);

CREATE TABLE historial (
  id INTEGER PRIMARY KEY,
  referencia TEXT NOT NULL REFERENCES pedidos(referencia),
  fecha TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  cambio TEXT NOT NULL,
  quien TEXT NOT NULL
);
CREATE INDEX historial_referencia ON historial(referencia, id);

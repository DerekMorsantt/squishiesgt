-- Cuentas opcionales (entran con un código por correo, sin contraseña), puntos y avisos de productos nuevos.
CREATE TABLE cuentas (
  id TEXT PRIMARY KEY,
  correo TEXT NOT NULL UNIQUE,
  nombre TEXT NOT NULL DEFAULT '',
  foto TEXT NOT NULL DEFAULT 'saluda',
  puntos INTEGER NOT NULL DEFAULT 0 CHECK (puntos >= 0),
  -- 1 = quiere recibir por correo los productos nuevos.
  avisos INTEGER NOT NULL DEFAULT 0,
  -- Clave del enlace para dejar de recibirlos.
  baja TEXT NOT NULL UNIQUE,
  ultimo_aviso INTEGER NOT NULL DEFAULT 0,
  creado TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Del código y de la sesión solo se guarda la huella, nunca el valor.
CREATE TABLE codigos (
  correo TEXT PRIMARY KEY,
  huella TEXT NOT NULL,
  vence INTEGER NOT NULL,
  intentos INTEGER NOT NULL DEFAULT 0,
  enviado INTEGER NOT NULL,
  desde INTEGER NOT NULL,
  envios INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE sesiones (
  huella TEXT PRIMARY KEY,
  cuenta TEXT NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE,
  vence INTEGER NOT NULL
);
CREATE INDEX sesiones_cuenta ON sesiones(cuenta);

CREATE TABLE movimientos (
  id INTEGER PRIMARY KEY,
  cuenta TEXT NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE,
  referencia TEXT NOT NULL,
  motivo TEXT NOT NULL CHECK (motivo IN ('compra', 'canje', 'devolucion')),
  cantidad INTEGER NOT NULL,
  creado TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (referencia, motivo)
);
CREATE INDEX movimientos_cuenta ON movimientos(cuenta, id);

ALTER TABLE pedidos ADD COLUMN cuenta TEXT;
-- Centavos de productos pagados con puntos: todo o nada.
ALTER TABLE pedidos ADD COLUMN canje INTEGER NOT NULL DEFAULT 0;
CREATE INDEX pedidos_cuenta ON pedidos(cuenta, creado DESC);

-- Teléfonos y computadoras que aceptaron notificaciones. No guarda de quién son.
CREATE TABLE dispositivos (
  direccion TEXT PRIMARY KEY,
  ultimo_aviso INTEGER NOT NULL DEFAULT 0,
  creado TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE avisos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  titulo TEXT NOT NULL,
  texto TEXT NOT NULL,
  productos TEXT NOT NULL DEFAULT '[]',
  creado TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE correos_dia (dia TEXT PRIMARY KEY, cantidad INTEGER NOT NULL);

-- Recomendar a un amigo: cada cuenta tiene un código para su enlace y gana puntos cuando el amigo recibe su primera compra.
ALTER TABLE cuentas ADD COLUMN invitacion TEXT;
UPDATE cuentas SET invitacion = lower(hex(randomblob(5)));
CREATE UNIQUE INDEX cuentas_invitacion ON cuentas(invitacion);

-- Cuenta que recomendó la tienda a quien hizo el pedido.
ALTER TABLE pedidos ADD COLUMN recomienda TEXT;
CREATE INDEX pedidos_telefono ON pedidos(json_extract(datos, '$.telefono'));

-- Se rehace la tabla para admitir los motivos nuevos.
CREATE TABLE movimientos_nuevos (
  id INTEGER PRIMARY KEY,
  cuenta TEXT NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE,
  referencia TEXT NOT NULL,
  motivo TEXT NOT NULL CHECK (motivo IN ('compra', 'canje', 'devolucion', 'recomendacion', 'recomendacion-devuelta')),
  cantidad INTEGER NOT NULL,
  creado TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (referencia, motivo)
);
INSERT INTO movimientos_nuevos SELECT id, cuenta, referencia, motivo, cantidad, creado FROM movimientos;
DROP TABLE movimientos;
ALTER TABLE movimientos_nuevos RENAME TO movimientos;
CREATE INDEX movimientos_cuenta ON movimientos(cuenta, id);

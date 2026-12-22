CREATE TABLE visualizacoes (
  dia TEXT NOT NULL,
  pagina TEXT NOT NULL,
  quantidade INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (pagina, dia)
);

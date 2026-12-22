CREATE TABLE artigos (
  owner TEXT NOT NULL,
  id TEXT NOT NULL,
  revision INTEGER NOT NULL,
  item TEXT NOT NULL,
  PRIMARY KEY (owner, id)
);

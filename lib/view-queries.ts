// Article status is checked inside the increment itself. Suppressed examples must
// not fall back to their published seed when a draft or tombstone is present.
const allowed=`(?3='' OR COALESCE((SELECT json_extract(item,'$.status') FROM artigos
    WHERE owner=?4 AND id=?3),CASE WHEN ?5=1 THEN 'published' ELSE '' END)='published')`
export const increment=`INSERT INTO visualizacoes (dia,pagina,quantidade)
  SELECT ?1,?2,1 WHERE ${allowed}
  ON CONFLICT(pagina,dia) DO UPDATE SET quantidade=quantidade+1`
export const totals=`SELECT COALESCE(SUM(quantidade),0) AS total,
    CASE WHEN ?3<>'' AND ${allowed}
      THEN COALESCE(SUM(CASE WHEN pagina=?2 THEN quantidade ELSE 0 END),0)
      ELSE 0 END AS artigo
    FROM visualizacoes WHERE dia<=?1`
export const breakdown=`SELECT pagina, SUM(quantidade) AS total,
  SUM(CASE WHEN dia=?1 THEN quantidade ELSE 0 END) AS hoje,
  SUM(CASE WHEN dia>=?2 THEN quantidade ELSE 0 END) AS semana,
  SUM(CASE WHEN dia>=?3 THEN quantidade ELSE 0 END) AS mes
  FROM visualizacoes WHERE dia<=?1 GROUP BY pagina`

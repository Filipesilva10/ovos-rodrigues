// eslint-disable-next-line no-unused-vars
module.exports = function errorHandler(err, req, res, next) {
  console.error(err.stack);

  if (err.code === '23505') {
    return res.status(409).json({ error: 'Registro duplicado.' });
  }
  if (err.code === '23503') {
    return res.status(400).json({ error: 'Referência inválida (chave estrangeira).' });
  }
  if (err.code === '23514') {
    return res.status(400).json({ error: 'Valor inválido para o campo.' });
  }

  res.status(err.status || 500).json({
    error: err.message || 'Erro interno do servidor.',
  });
};

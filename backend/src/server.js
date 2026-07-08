const express = require('express');
const cors = require('cors');
const fornecedoresRouter = require('./routes/fornecedores');
const produtosRouter = require('./routes/produtos');
const associacaoRouter = require('./routes/associacao');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

app.use('/api/fornecedores', fornecedoresRouter);
app.use('/api/produtos', produtosRouter);
app.use('/api/produtos/:id/fornecedores', associacaoRouter);

app.get('/', (req, res) => {
  res.json({ message: 'API de Cadastro de Fornecedores rodando!' });
});

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});

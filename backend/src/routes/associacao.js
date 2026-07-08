const express = require('express');
const router = express.Router({ mergeParams: true });
const db = require('../database');

// LISTAR fornecedores associados a um produto
router.get('/', (req, res) => {
  const { id } = req.params;

  // Verificar se o produto existe
  db.get('SELECT id FROM produtos WHERE id = ?', [id], (err, produto) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!produto) {
      return res.status(404).json({ error: 'Produto não encontrado.' });
    }

    db.all(
      `SELECT f.id, f.nome_empresa, f.cnpj, pf.created_at AS associado_em
       FROM produto_fornecedor pf
       JOIN fornecedores f ON f.id = pf.fornecedor_id
       WHERE pf.produto_id = ?
       ORDER BY f.nome_empresa`,
      [id],
      (err, rows) => {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        res.json(rows);
      }
    );
  });
});

// ASSOCIAR fornecedor a um produto
router.post('/', (req, res) => {
  const { id } = req.params;
  const { fornecedor_id } = req.body;

  // Validar se fornecedor_id foi informado
  if (!fornecedor_id) {
    return res.status(400).json({
      erros: { fornecedor_id: 'O ID do fornecedor é obrigatório.' }
    });
  }

  // Verificar se o produto existe
  db.get('SELECT id FROM produtos WHERE id = ?', [id], (err, produto) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!produto) {
      return res.status(404).json({ error: 'Produto não encontrado.' });
    }

    // Verificar se o fornecedor existe
    db.get('SELECT id FROM fornecedores WHERE id = ?', [fornecedor_id], (err, fornecedor) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      if (!fornecedor) {
        return res.status(404).json({ error: 'Fornecedor não encontrado.' });
      }

      // 2º cenário: verificar se já está associado
      db.get(
        'SELECT 1 FROM produto_fornecedor WHERE produto_id = ? AND fornecedor_id = ?',
        [id, fornecedor_id],
        (err, row) => {
          if (err) {
            return res.status(500).json({ error: err.message });
          }
          if (row) {
            return res.status(409).json({
              erros: { fornecedor_id: 'Fornecedor já está associado a este produto!' }
            });
          }

          // 1º cenário: associar com sucesso
          db.run(
            'INSERT INTO produto_fornecedor (produto_id, fornecedor_id) VALUES (?, ?)',
            [id, fornecedor_id],
            function (err) {
              if (err) {
                return res.status(500).json({ error: err.message });
              }
              res.status(201).json({
                message: 'Fornecedor associado com sucesso ao produto!'
              });
            }
          );
        }
      );
    });
  });
});

// DESASSOCIAR fornecedor de um produto
router.delete('/:fornecedorId', (req, res) => {
  const { id, fornecedorId } = req.params;

  db.run(
    'DELETE FROM produto_fornecedor WHERE produto_id = ? AND fornecedor_id = ?',
    [id, fornecedorId],
    function (err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Associação não encontrada.' });
      }
      res.json({ message: 'Fornecedor desassociado com sucesso!' });
    }
  );
});

module.exports = router;

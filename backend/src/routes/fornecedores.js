const express = require('express');
const router = express.Router();
const db = require('../database');

// Valida os campos obrigatórios do fornecedor
function validarFornecedor(body) {
  const erros = {};

  if (!body.nome_empresa || body.nome_empresa.trim() === '') {
    erros.nome_empresa = 'O nome da empresa é obrigatório.';
  }
  if (!body.cnpj || body.cnpj.trim() === '') {
    erros.cnpj = 'O CNPJ é obrigatório.';
  } else if (!/^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/.test(body.cnpj)) {
    erros.cnpj = 'O CNPJ deve estar no formato 00.000.000/0000-00.';
  }
  if (!body.endereco || body.endereco.trim() === '') {
    erros.endereco = 'O endereço é obrigatório.';
  }
  if (!body.telefone || body.telefone.trim() === '') {
    erros.telefone = 'O telefone é obrigatório.';
  } else if (!/^\(\d{2}\)\s\d{4}-\d{4}$/.test(body.telefone)) {
    erros.telefone = 'O telefone deve estar no formato (00) 0000-0000.';
  }
  if (!body.email || body.email.trim() === '') {
    erros.email = 'O e-mail é obrigatório.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) {
    erros.email = 'Informe um e-mail válido.';
  }
  if (!body.contato_principal || body.contato_principal.trim() === '') {
    erros.contato_principal = 'O contato principal é obrigatório.';
  }

  return erros;
}

// LISTAR todos os fornecedores
router.get('/', (req, res) => {
  db.all('SELECT * FROM fornecedores ORDER BY created_at DESC', (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

// BUSCAR fornecedor por ID
router.get('/:id', (req, res) => {
  db.get('SELECT * FROM fornecedores WHERE id = ?', [req.params.id], (err, row) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!row) {
      return res.status(404).json({ error: 'Fornecedor não encontrado.' });
    }
    res.json(row);
  });
});

// CADASTRAR novo fornecedor
router.post('/', (req, res) => {
  // 3º cenário: validação de campos obrigatórios
  const erros = validarFornecedor(req.body);
  if (Object.keys(erros).length > 0) {
    return res.status(400).json({ erros });
  }

  const { nome_empresa, cnpj, endereco, telefone, email, contato_principal } = req.body;

  // 2º cenário: verificar CNPJ duplicado
  db.get('SELECT id FROM fornecedores WHERE cnpj = ?', [cnpj], (err, row) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (row) {
      return res.status(409).json({
        erros: { cnpj: 'Fornecedor com esse CNPJ já está cadastrado!' }
      });
    }

    // 1º cenário: sucesso
    db.run(
      `INSERT INTO fornecedores (nome_empresa, cnpj, endereco, telefone, email, contato_principal)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [nome_empresa, cnpj, endereco, telefone, email, contato_principal],
      function (err) {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        res.status(201).json({
          message: 'Fornecedor cadastrado com sucesso!',
          id: this.lastID
        });
      }
    );
  });
});

// ATUALIZAR fornecedor
router.put('/:id', (req, res) => {
  const erros = validarFornecedor(req.body);
  if (Object.keys(erros).length > 0) {
    return res.status(400).json({ erros });
  }

  const { nome_empresa, cnpj, endereco, telefone, email, contato_principal } = req.body;

  // Verificar se o CNPJ já existe em outro registro
  db.get('SELECT id FROM fornecedores WHERE cnpj = ? AND id != ?', [cnpj, req.params.id], (err, row) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (row) {
      return res.status(409).json({
        erros: { cnpj: 'Fornecedor com esse CNPJ já está cadastrado!' }
      });
    }

    db.run(
      `UPDATE fornecedores
       SET nome_empresa = ?, cnpj = ?, endereco = ?, telefone = ?, email = ?, contato_principal = ?
       WHERE id = ?`,
      [nome_empresa, cnpj, endereco, telefone, email, contato_principal, req.params.id],
      function (err) {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        if (this.changes === 0) {
          return res.status(404).json({ error: 'Fornecedor não encontrado.' });
        }
        res.json({ message: 'Fornecedor atualizado com sucesso!' });
      }
    );
  });
});

// EXCLUIR fornecedor
router.delete('/:id', (req, res) => {
  db.run('DELETE FROM fornecedores WHERE id = ?', [req.params.id], function (err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Fornecedor não encontrado.' });
    }
    res.json({ message: 'Fornecedor excluído com sucesso!' });
  });
});

module.exports = router;

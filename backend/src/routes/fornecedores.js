const express = require('express')
const router = express.Router()
const ctrl = require('../controllers/fornecedoresController')

router.get('/', ctrl.listar)
router.get('/:id', ctrl.buscar)
router.post('/', ctrl.criar)
router.put('/:id', ctrl.atualizar)
router.delete('/:id', ctrl.excluir)

module.exports = router

const svc = require('../services/financialService');

// Contas a Pagar
const getPayable        = async (req,res,next) => { try{res.json(await svc.getPayable(req.query));}       catch(e){next(e);} };
const createPayable     = async (req,res,next) => { try{res.status(201).json(await svc.createPayable(req.body));} catch(e){next(e);} };
const payPayable        = async (req,res,next) => { try{res.json(await svc.payPayable(req.params.id));}   catch(e){next(e);} };
const deletePayable     = async (req,res,next) => { try{res.json(await svc.deletePayable(req.params.id));}catch(e){next(e);} };

// Contas a Receber
const getReceivable     = async (req,res,next) => { try{res.json(await svc.getReceivable(req.query));}    catch(e){next(e);} };
const createReceivable  = async (req,res,next) => { try{res.status(201).json(await svc.createReceivable(req.body));} catch(e){next(e);} };
const receiveReceivable = async (req,res,next) => { try{res.json(await svc.receiveReceivable(req.params.id));} catch(e){next(e);} };
const deleteReceivable  = async (req,res,next) => { try{res.json(await svc.deleteReceivable(req.params.id));}catch(e){next(e);} };

// Despesas
const getExpenses   = async (req,res,next) => { try{res.json(await svc.getExpenses(req.query));}              catch(e){next(e);} };
const createExpense = async (req,res,next) => { try{res.status(201).json(await svc.createExpense(req.body));} catch(e){next(e);} };
const deleteExpense = async (req,res,next) => { try{res.json(await svc.deleteExpense(req.params.id));}        catch(e){next(e);} };

// Relatórios
const salesReport  = async (req,res,next) => { try{res.json(await svc.getSalesReport(req.query));}  catch(e){next(e);} };
const profitReport = async (req,res,next) => { try{res.json(await svc.getProfitReport(req.query));} catch(e){next(e);} };
const cashFlow     = async (req,res,next) => { try{res.json(await svc.getCashFlow(req.query));}     catch(e){next(e);} };

module.exports = {
  getPayable, createPayable, payPayable, deletePayable,
  getReceivable, createReceivable, receiveReceivable, deleteReceivable,
  getExpenses, createExpense, deleteExpense,
  salesReport, profitReport, cashFlow,
};

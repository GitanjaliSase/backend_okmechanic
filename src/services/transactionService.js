// services/transactionService.js
const mysql = require('mysql2/promise');

class TransactionService {
  constructor(connection) {
    this.connection = connection;
  }

  static async create(connection) {
    return new TransactionService(connection);
  }

  async executeTransaction(operations) {
    const connection = await this.connection.getConnection();
    
    try {
      await connection.beginTransaction();
      
      const results = [];
      for (const operation of operations) {
        const result = await operation(connection);
        results.push(result);
      }
      
      await connection.commit();
      return results;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
}

module.exports = TransactionService;

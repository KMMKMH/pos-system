/* eslint-disable prettier/prettier */
import mysql from 'mysql2/promise'

export const db = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'possystem',
  waitForConnections: true,
  connectionLimit: 10
})
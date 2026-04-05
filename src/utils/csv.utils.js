const DANGEROUS_CSV_PREFIXES = ['=', '+', '-', '@'];

const sanitizeForCsv = (value) => {
  if (value === null || value === undefined) {
    return '';
  }

  let str = String(value).replace(/[\r\n]+/g, ' ');

  if (DANGEROUS_CSV_PREFIXES.some((prefix) => str.startsWith(prefix))) {
    str = `'${str}`;
  }

  // Escape CSV double quotes and always quote values.
  return `"${str.replace(/"/g, '""')}"`;
};

const toCsv = (headers, rows) => {
  const headerLine = headers.join(',');
  const rowLines = rows.map((row) => headers.map((header) => sanitizeForCsv(row[header])).join(','));

  return [headerLine, ...rowLines].join('\n');
};

module.exports = {
  toCsv,
};
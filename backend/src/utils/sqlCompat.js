const UPSERT_CONFLICT_KEYS = {
  enrollments: 'student_id, course_id',
  certificates: 'student_id, course_id',
  website_settings: 'setting_key',
  lesson_progress: 'student_id, lesson_id',
  reviews: 'course_id, student_id',
  assignment_submissions: 'assignment_id, student_id',
};

function convertPlaceholders(sql) {
  let idx = 0;
  let out = '';
  let inSingle = false;
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'" && sql[i - 1] !== '\\') {
      inSingle = !inSingle;
      out += ch;
    } else if (ch === '?' && !inSingle) {
      idx += 1;
      out += `$${idx}`;
    } else {
      out += ch;
    }
  }
  return out;
}

function translateMySqlToPg(rawSql) {
  let sql = rawSql.trim();

  // SHOW TABLES LIKE 'name' -> pg_tables check
  const showMatch = sql.match(/^SHOW\s+TABLES\s+LIKE\s+'([^']+)'/i);
  if (showMatch) {
    return `SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename = '${showMatch[1]}'`;
  }

  // Handle INSERT IGNORE INTO table ...
  let isIgnore = false;
  if (/^INSERT\s+IGNORE\s+INTO\s+/i.test(sql)) {
    isIgnore = true;
    sql = sql.replace(/^INSERT\s+IGNORE\s+INTO\s+/i, 'INSERT INTO ');
  }

  // Convert GROUP_CONCAT(expr SEPARATOR 'sep') -> STRING_AGG(expr, 'sep')
  sql = sql.replace(/GROUP_CONCAT\(([\s\S]*?)\s+SEPARATOR\s+('[^']*')\)/gi, 'STRING_AGG($1, $2)');

  // Date helpers
  sql = sql.replace(/DATE_ADD\(\s*NOW\(\)\s*,\s*INTERVAL\s+1\s+HOUR\s*\)/gi, "(NOW() + INTERVAL '1 hour')");
  sql = sql.replace(/CURDATE\(\)/gi, 'CURRENT_DATE');

  // Case-insensitive LIKE -> ILIKE
  sql = sql.replace(/\bLIKE\b/gi, 'ILIKE');

  // ON DUPLICATE KEY UPDATE -> ON CONFLICT (...) DO UPDATE SET ...
  const dupMatch = sql.match(/ON\s+DUPLICATE\s+KEY\s+UPDATE\s+([\s\S]+)$/i);
  if (dupMatch) {
    const tblMatch = sql.match(/^INSERT\s+INTO\s+([a-zA-Z0-9_]+)/i);
    const tableName = tblMatch ? tblMatch[1].toLowerCase() : '';
    const conflictCols = UPSERT_CONFLICT_KEYS[tableName] || 'id';
    let updateClause = dupMatch[1].trim().replace(/;$/, '');
    updateClause = updateClause.replace(/\bVALUES\s*\(\s*([a-zA-Z0-9_]+)\s*\)/gi, 'EXCLUDED.$1');
    sql = sql.slice(0, dupMatch.index).trim() + ` ON CONFLICT (${conflictCols}) DO UPDATE SET ${updateClause}`;
  } else if (isIgnore) {
    sql = sql.replace(/;$/, '') + ' ON CONFLICT DO NOTHING';
  }

  // Append RETURNING id for standard INSERTs so result.insertId matches mysql2
  if (/^INSERT\s+INTO\s+/i.test(sql) && !/\bRETURNING\b/i.test(sql) && !/\bON\s+CONFLICT\s+DO\s+NOTHING\b/i.test(sql)) {
    sql = sql.replace(/;$/, '') + ' RETURNING id';
  }

  return convertPlaceholders(sql);
}

module.exports = { translateMySqlToPg };

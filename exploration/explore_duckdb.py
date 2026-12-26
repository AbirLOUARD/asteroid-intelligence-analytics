import duckdb

conn = duckdb.connect("data/asteroid.duckdb")

result = conn.execute("""
    SELECT 'Hello Asteroid' AS message
""").fetchall()

print(result)

conn.close()
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

await using var connection = new SqliteConnection("Data Source=:memory:");
await connection.OpenAsync();
var options = new DbContextOptionsBuilder<Library>().UseSqlite(connection).Options;
await using var db = new Library(options);
await db.Database.EnsureCreatedAsync();
db.Books.AddRange(
    new Book { Title = "Locks", Available = true },
    new Book { Title = "LINQ", Available = false },
    new Book { Title = "Lifetimes", Available = true },
    new Book { Title = "Async", Available = true });
await db.SaveChangesAsync();
db.ChangeTracker.Clear();

var query = db.Books.Where(book => book.Available)
    .OrderBy(book => book.Title).ThenBy(book => book.Id)
    .Select(book => new BookCard(book.Id, book.Title))
    .Take(2);
Console.WriteLine(query.ToQueryString());
var cards = await query.ToListAsync();
foreach (var card in cards)
    Console.WriteLine($"{card.Id}: {card.Title}");

if (!cards.SequenceEqual([new BookCard(4, "Async"), new BookCard(3, "Lifetimes")]))
    throw new InvalidOperationException("Неверные ID или порядок");
if (db.ChangeTracker.HasChanges() || db.ChangeTracker.Entries().Any())
    throw new InvalidOperationException("Проекция загрузила отслеживаемую сущность");
Console.WriteLine("Проверки пройдены");

record BookCard(int Id, string Title);

class Book
{
    public int Id { get; set; }
    public required string Title { get; set; }
    public bool Available { get; set; }
}

class Library(DbContextOptions<Library> options) : DbContext(options)
{
    public DbSet<Book> Books => Set<Book>();
}

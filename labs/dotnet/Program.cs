using System.Text.Json;
using Microsoft.AspNetCore.Http.HttpResults;

var app = WebApplication.CreateBuilder(args).Build();

app.MapGet("/orders/top", TopOrders);
app.Run();

static async Task<Results<Ok<OrderTotal[]>, BadRequest<string>>> TopOrders(
    int? limit, IWebHostEnvironment environment, CancellationToken cancellationToken)
{
    var count = limit ?? 3;
    if (count is < 1 or > 100)
        return TypedResults.BadRequest("limit должен быть от 1 до 100");

    await using var file = File.OpenRead(Path.Combine(environment.ContentRootPath, "orders.json"));
    var orders = await JsonSerializer.DeserializeAsync<Order[]>(file, cancellationToken: cancellationToken)
        ?? throw new InvalidDataException("Ожидался массив заказов");

    HashSet<string> paidStatuses = [with(StringComparer.OrdinalIgnoreCase), "paid", "shipped"];
    var totals = orders.Where(order => paidStatuses.Contains(order.Status))
        .GroupBy(order => order.Customer, StringComparer.Ordinal)
        .Select(group => new OrderTotal(group.Key, group.Sum(order => order.Amount)))
        .OrderByDescending(total => total.Amount)
        .ThenBy(total => total.Customer, StringComparer.Ordinal)
        .Take(count)
        .ToArray();
    return TypedResults.Ok(totals);
}

record Order(string Customer, decimal Amount, string Status);
record OrderTotal(string Customer, decimal Amount);

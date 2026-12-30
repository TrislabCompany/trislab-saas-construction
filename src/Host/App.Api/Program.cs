using App.Api;
using App.Api.Platform;
using Trislab.Framework.Eventing;
using Trislab.Framework.Shared.Health;
using Trislab.Framework.Shared.Multitenancy;
using Trislab.Framework.Tenancy;
using Trislab.Framework.Web;
using Trislab.Framework.Web.Modules;
<<<<<<< this repository
using Trislab.Modules.Auditing;
using Trislab.Modules.Identity;
using Trislab.Modules.Identity.Contracts.v1.Tokens.TokenGeneration;
using Trislab.Modules.Identity.Features.v1.Tokens.TokenGeneration;
using Trislab.Modules.Multitenancy;
using Trislab.Modules.Multitenancy.Contracts.v1.GetTenantStatus;
using Trislab.Modules.Webhooks;
using Trislab.Modules.Parties;
using Trislab.Modules.InvoiceDocuments;
using Trislab.Modules.InvoiceDocuments.Si;
using Trislab.Modules.SubscriptionsUsage;
using Trislab.Modules.Multitenancy.Features.v1.GetTenantStatus;
=======
>>>>>>> v0.3.1
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.Extensions.DependencyInjection.Extensions;
using System.Reflection;
using System.Text.Json.Serialization;

var builder = WebApplication.CreateBuilder(args);

// The platform's settings (DATABASE_URL, REDIS_URL, …) become the options the building blocks read.
builder.Configuration.AddPlatformSettings();

// Serialize enums as string names (reads still accept names or integers). [Flags] enums (AuditTag, BodyCapture)
// opt back to numeric via their own NumericEnumConverter since comma-joined flag strings break bitwise consumers. Frontends mirror this as string unions.
builder.Services.ConfigureHttpJsonOptions(options =>
{
    options.SerializerOptions.Converters.Add(new JsonStringEnumConverter());
});

<<<<<<< this repository
builder.Services.AddMediator(o =>
{
    o.ServiceLifetime = ServiceLifetime.Scoped;
    o.Assemblies =
    [
        typeof(GenerateTokenCommand),
        typeof(GenerateTokenCommandHandler),
        typeof(GetTenantStatusQuery),
        typeof(GetTenantStatusQueryHandler),
        typeof(Trislab.Modules.Auditing.Contracts.AuditEnvelope),
        typeof(Trislab.Modules.Auditing.Persistence.AuditDbContext),
        typeof(Trislab.Modules.Webhooks.Contracts.v1.CreateWebhookSubscription.CreateWebhookSubscriptionCommand),
        typeof(Trislab.Modules.Webhooks.WebhooksModule),
        typeof(Trislab.Modules.SubscriptionsUsage.Contracts.BillingContractsMarker),
        typeof(Trislab.Modules.SubscriptionsUsage.SubscriptionsUsageModule),
        typeof(Trislab.Modules.Files.Contracts.v1.Commands.RequestUploadUrlCommand),
        typeof(Trislab.Modules.Files.FilesModule),
        typeof(Trislab.Modules.Notifications.Contracts.v1.Commands.MarkNotificationReadCommand),
        typeof(Trislab.Modules.Notifications.NotificationsModule),
        typeof(Trislab.Modules.Translations.Contracts.TranslationsContractsMarker),
        typeof(Trislab.Modules.Translations.TranslationsModule),
        typeof(Trislab.Modules.Parties.Contracts.PartiesContractsMarker),
        typeof(Trislab.Modules.Parties.PartiesModule),
        typeof(Trislab.Modules.InvoiceDocuments.Contracts.InvoiceDocumentsContractsMarker),
        typeof(Trislab.Modules.InvoiceDocuments.InvoiceDocumentsModule),
        // [product-modules:mediator] scripts/add-module.mjs adds a product module's two markers above this line
    ];
});

var moduleAssemblies = new Assembly[]
{
    typeof(IdentityModule).Assembly,
    typeof(MultitenancyModule).Assembly,
    typeof(AuditingModule).Assembly,
    typeof(Trislab.Modules.Files.FilesModule).Assembly,
    typeof(WebhooksModule).Assembly,
    typeof(SubscriptionsUsageModule).Assembly,
    typeof(Trislab.Modules.Notifications.NotificationsModule).Assembly,
    typeof(Trislab.Modules.Translations.TranslationsModule).Assembly,
    typeof(PartiesModule).Assembly,
    typeof(InvoiceDocumentsModule).Assembly,
    // [product-modules:assemblies] scripts/add-module.mjs adds a product module's assembly above this line
};
=======
// The modules: Mediator over their Contracts and handlers, and their assemblies, are generated from the module
// descriptions by scripts/generate-modules.py (src/Host/App.Api/Modules.g.cs); adding a module edits no file here.
builder.Services.AddGeneratedMediator();
>>>>>>> v0.3.1

// Tenancy first: this host serves many tenants, from the tenant catalog of the Multitenancy module. Every module
// registered above supports multi-tenant mode. A single-tenant product starts from tl-product-webapp instead.
builder.AddTrislabTenancy(t => t.UseMultitenant());

builder.AddTrislabPlatform(o =>
{
    o.EnableCaching = true;
    o.EnableMailing = true;
    o.EnableJobs = true;
    o.EnableQuotas = true;
    o.EnableSse = true;
    o.EnableRealtime = true;
});

// The transactional outbox is framework infrastructure with exactly one owner
// (EventingDbContext), so the host registers it once for every module (issue #1349).
builder.Services.AddEventingCore(builder.Configuration);

<<<<<<< this repository
builder.AddModules(moduleAssemblies);
// The Slovenian rule pack of InvoiceDocuments; a product adds the packs of the countries it serves.
builder.Services.AddInvoiceDocumentsSi();
=======
builder.AddModules(GeneratedModules.Assemblies);
// What a module registers beyond its module class (a country's rule pack, for one; a product adds the packs
// of the countries it serves): the "services" of its description.
builder.Services.AddGeneratedModuleServices();
>>>>>>> v0.3.1

// Self-heal deployments carrying retired per-module `{module}-outbox-dispatcher` Hangfire recurring jobs
// (the outbox is now dispatched by OutboxDispatcherHostedService). No-op once the storage is clean.
builder.Services.AddHostedService<App.Api.OrphanedOutboxRecurringJobCleanupService>();

// Demo data is provisioned by the DbMigrator's `seed-demo` verb, not the API — the API never mutates data on startup.
// See src/Host/App.DbMigrator/README.md.

// The OpenAPI document is written at build time by running this host under dotnet-getdocument (scripts/api-contract.mjs).
// That run only needs the endpoints: no hosted service starts, so no database, cache or job store is reached.
if (Assembly.GetEntryAssembly()?.GetName().Name == "GetDocument.Insider")
{
    builder.Services.RemoveAll<IHostedService>();
}

var app = builder.Build();
PlatformConfiguration.LogWarnings(app.Configuration, app.Logger);

app.UseTrislabTenancy();
app.UseTrislabPlatform(p =>
{
    p.MapModules = true;
    p.ServeStaticFiles = true;
    p.UseQuotas = true;
    p.MapSseEndpoints = true;
    p.MapRealtime = true;
});

// The platform's probes: /healthz while the process runs, /readyz once every health check passes:
// the module databases, Hangfire, and the cache when REDIS_URL is set. The details-only checks
// (storage) are left out, as in /api/health/ready: files fail while storage is down, but the rest
// of the app works, so the platform must not take the API out of rotation for it.
app.MapHealthChecks("/healthz", new HealthCheckOptions { Predicate = _ => false }).AllowAnonymous();
app.MapHealthChecks("/readyz", new HealthCheckOptions { Predicate = c => !c.Tags.Contains(HealthCheckTags.DetailsOnly) }).AllowAnonymous();

// Called through a front end, shows that its /api proxy reaches the API.
app.MapGet("/api/health/info", (IConfiguration config) => TypedResults.Ok(new ApiInfo(
       "App.Api",
       typeof(Program).Assembly.GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion,
       config["Platform:Environment"])))
   .WithTags("Health")
   .AllowAnonymous();

await app.RunAsync();
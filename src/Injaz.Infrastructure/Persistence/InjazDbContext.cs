using System;
using System.Threading;
using System.Threading.Tasks;
using Injaz.Application.Interfaces;
using Injaz.Domain.Common;
using Injaz.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Injaz.Infrastructure.Persistence;

public class InjazDbContext : DbContext
{
    private readonly ICurrentUserService? _currentUserService;

    public InjazDbContext(DbContextOptions<InjazDbContext> options, ICurrentUserService? currentUserService = null) : base(options)
    {
        _currentUserService = currentUserService;
    }

    private long? CurrentCompanyId => _currentUserService?.CompanyId;

    public DbSet<Company> Companies { get; set; }
    public DbSet<User> Users { get; set; }
    public DbSet<City> Cities { get; set; }
    public DbSet<CompanyService> CompanyServices { get; set; }
    public DbSet<Order> Orders { get; set; }
    public DbSet<OrderItem> OrderItems { get; set; }
    public DbSet<OrderEmployee> OrderEmployees { get; set; }
    public DbSet<Employee> Employees { get; set; }
    public DbSet<Driver> Drivers { get; set; }
    public DbSet<OrderFinancialInfo> OrderFinancialInfos { get; set; }
    public DbSet<SettlementBatch> SettlementBatches { get; set; }

    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        configurationBuilder.Properties<decimal>().HaveColumnType("decimal(18,2)");
        base.ConfigureConventions(configurationBuilder);
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Order -> OrderItems
        modelBuilder.Entity<Order>()
            .HasMany(o => o.OrderItems)
            .WithOne(oi => oi.Order)
            .HasForeignKey(oi => oi.OrderId)
            .OnDelete(DeleteBehavior.Restrict);

        // OrderItem -> CompanyService
        modelBuilder.Entity<OrderItem>()
            .HasOne(oi => oi.CompanyService)
            .WithMany()
            .HasForeignKey(oi => oi.CompanyServiceId)
            .OnDelete(DeleteBehavior.Restrict);

        // Order -> OrderEmployees
        modelBuilder.Entity<Order>()
            .HasMany(o => o.OrderEmployees)
            .WithOne()
            .HasForeignKey(oe => oe.OrderId)
            .OnDelete(DeleteBehavior.Restrict);

        // OrderEmployee -> Employee
        modelBuilder.Entity<OrderEmployee>()
            .HasOne(oe => oe.Employee)
            .WithMany()
            .HasForeignKey(oe => oe.EmployeeId)
            .OnDelete(DeleteBehavior.Restrict);

        // OrderEmployee -> Company
        modelBuilder.Entity<OrderEmployee>()
            .HasOne<Company>()
            .WithMany()
            .HasForeignKey(oe => oe.CompanyId)
            .OnDelete(DeleteBehavior.Restrict);

        // Global Query Filters
        modelBuilder.Entity<Company>().HasQueryFilter(e => !e.IsDeleted);
        modelBuilder.Entity<User>().HasQueryFilter(e => !e.IsDeleted && (CurrentCompanyId == null || e.CompanyId == CurrentCompanyId || e.CompanyId == null));
        modelBuilder.Entity<CompanyService>().HasQueryFilter(e => !e.IsDeleted && (CurrentCompanyId == null || e.CompanyId == CurrentCompanyId));
        modelBuilder.Entity<Order>().HasQueryFilter(e => !e.IsDeleted && (CurrentCompanyId == null || e.CompanyId == CurrentCompanyId));
        modelBuilder.Entity<OrderItem>().HasQueryFilter(e => !e.IsDeleted && (CurrentCompanyId == null || e.CompanyId == CurrentCompanyId));
        modelBuilder.Entity<OrderEmployee>().HasQueryFilter(e => !e.IsDeleted && (CurrentCompanyId == null || e.CompanyId == CurrentCompanyId));
        modelBuilder.Entity<Employee>().HasQueryFilter(e => !e.IsDeleted && (CurrentCompanyId == null || e.CompanyId == CurrentCompanyId));
        modelBuilder.Entity<Driver>().HasQueryFilter(e => !e.IsDeleted);
        modelBuilder.Entity<OrderFinancialInfo>().HasQueryFilter(e => !e.IsDeleted && (CurrentCompanyId == null || e.CompanyId == CurrentCompanyId));

        modelBuilder.Entity<OrderFinancialInfo>()
            .HasOne(f => f.TenantSettlementBatch)
            .WithMany(b => b.TenantFinancialRecords)
            .HasForeignKey(f => f.TenantSettlementBatchId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<OrderFinancialInfo>()
            .HasOne(f => f.DriverSettlementBatch)
            .WithMany(b => b.DriverFinancialRecords)
            .HasForeignKey(f => f.DriverSettlementBatchId)
            .OnDelete(DeleteBehavior.Restrict);

        // Apply SoftDelete filter to the new entity
        modelBuilder.Entity<SettlementBatch>().HasQueryFilter(e => !e.IsDeleted && (CurrentCompanyId == null || (e.EntityType == "Tenant" && e.EntityId == CurrentCompanyId)));
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        var currentUserId = _currentUserService?.UserId ?? 0;

        foreach (var entry in ChangeTracker.Entries<AuditableEntity>())
        {
            switch (entry.State)
            {
                case EntityState.Added:
                    entry.Entity.CreatedAt = DateTime.UtcNow;
                    entry.Entity.CreatedBy = currentUserId;
                    break;
                case EntityState.Modified:
                    entry.Entity.UpdatedAt = DateTime.UtcNow;
                    entry.Entity.UpdatedBy = currentUserId;
                    break;
            }
        }

        foreach (var entry in ChangeTracker.Entries<SoftDeleteEntity>())
        {
            if (entry.State == EntityState.Deleted)
            {
                entry.State = EntityState.Modified;
                entry.Entity.IsDeleted = true;
                entry.Entity.DeletedAt = DateTime.UtcNow;
                entry.Entity.DeletedBy = currentUserId;
            }
        }

        return base.SaveChangesAsync(cancellationToken);
    }
}

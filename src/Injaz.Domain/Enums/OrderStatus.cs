namespace Injaz.Domain.Enums
{
    public enum OrderStatus
    {
        Pending = 1,       // Customer requested via the special URL
        Confirmed = 2,     // Admin approved and assigned crew
        InProgress = 3,    // Crew is on site
        Completed = 4,     // Job is done and paid/invoiced
        Canceled = 5,      // Customer canceled
        Rejected = 6       // Admin rejected due to capacity
    }
}
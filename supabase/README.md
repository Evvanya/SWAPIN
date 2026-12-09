# Supabase setup

1. Run `schema.sql` in the Supabase SQL Editor for a new project.
2. If `schema.sql` was already run, run `donation-workflow-upgrade.sql` once after it. The upgrade adds donation weight and condition data, pickup requests, partner roles, map coordinates, row-level security policies, and the privacy-preserving impact summary.
3. Run `creator-workflow-upgrade.sql` after the donation workflow upgrade to assign each pickup task to one creator and prevent duplicate claims. It adds a nullable assignment column and safe claim/complete functions; it does not delete or reset records.
4. Refresh the SWAPIN app after the queries succeed. Add active drop points in `/admin/dashboard`; add latitude and longitude if they should appear on the distribution map.

The SQL files are safe to re-run for the included tables, columns, indexes, policies, and functions.

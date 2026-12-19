| started (UTC)    | trigger                 | result    | duration | artifact |
|------------------|-------------------------|-----------|----------|----------|
| Nov 22 01:00     | schedule                | cancelled | 6h 0m    | none     |
| Nov 29 01:00     | schedule                | cancelled | 6h 0m    | none     |
| Dec 2 14:12      | pull_request (spec PR)  | cancelled | 6h 0m    | none     |
| Dec 6 01:00      | schedule                | cancelled | 6h 0m    | none     |
| Dec 13 01:00     | schedule                | cancelled | 6h 0m    | none     |

Log tail is the same every time: the fuzz step is still printing request
progress when "The job running on runner ... has exceeded the maximum execution
time of 360 minutes" appears. Image build plus compile takes about 9 minutes.

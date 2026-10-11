# Security Policy

Report credential/session leakage, authorization bypass or unintended/duplicate effects privately to
the repository owner. Telegram authorization material belongs to the trusted browser PRT/Adapter side;
it must not reach Hub, external Invokers, descriptors, events or logs.

Browser JavaScript and the serving origin are part of this trust boundary. The API hash delivered to
JavaScript is not a server-protected secret. Host must enforce local Exposure before Adapter invocation,
secure same-origin asset delivery and clear transient login input. Telegram login grants no PDE access.

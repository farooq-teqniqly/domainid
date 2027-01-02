using Workerd = import "/workerd/workerd.capnp";

const config :Workerd.Config = (
  services = [(
    name = "main",
    worker = (
      modules = [(name = "worker", esModule = embed "worker.js")],
      # Deliberately old: later dates turn on Node.js APIs, which would hide a use of one in src/.
      compatibilityDate = "2024-01-01",
    ),
  )],
);

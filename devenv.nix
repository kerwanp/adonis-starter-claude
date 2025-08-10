{ pkgs, lib, config, inputs, ... }:

{
  packages = [ ];

  services = {
    postgres = {
      enable = true;
      listen_addresses = "127.0.0.1";
      initialDatabases = [ { name = "adonis"; } ];
      initialScript = ''
        CREATE USER adonis SUPERUSER;
      '';
    };
    redis = {
      enable = true;
    };
  };
}

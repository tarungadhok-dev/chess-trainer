#!/usr/bin/perl
# Minimal static file server for local preview/testing of the Chess Trainer.
# Usage: perl serve.pl [port]   (serves files from its own directory)
use strict;
use warnings;
use IO::Socket::INET;
use Cwd 'abs_path';
use File::Basename;

my $port = $ARGV[0] || 8123;
my $root = dirname(abs_path($0));

my %MIME = (
  html => 'text/html; charset=utf-8',
  js   => 'application/javascript; charset=utf-8',
  css  => 'text/css; charset=utf-8',
  json => 'application/json; charset=utf-8',
  svg  => 'image/svg+xml',
  png  => 'image/png',
  ico  => 'image/x-icon',
);

my $server = IO::Socket::INET->new(
  LocalHost => '127.0.0.1',
  LocalPort => $port,
  Proto     => 'tcp',
  Listen    => 20,
  ReuseAddr => 1,
) or die "Cannot bind to port $port: $!\n";

$| = 1;
print "Serving $root on http://127.0.0.1:$port\n";

while (my $client = $server->accept()) {
  my $req = <$client>;
  if (!defined $req) { close $client; next; }
  # Drain headers.
  while (my $line = <$client>) { last if $line =~ /^\r?\n$/; }

  if ($req =~ m{^GET\s+(\S+)\s+HTTP}) {
    my $path = $1;
    $path =~ s/\?.*$//;       # strip query string
    $path = '/index.html' if $path eq '/';
    $path =~ s{\.\.}{}g;       # very basic traversal guard
    my $file = $root . $path;
    if (-f $file) {
      my ($ext) = $file =~ /\.([^.]+)$/;
      my $mime = $MIME{ lc($ext // '') } || 'application/octet-stream';
      open my $fh, '<:raw', $file or do { send_500($client); next; };
      local $/; my $body = <$fh>; close $fh;
      print $client "HTTP/1.1 200 OK\r\n";
      print $client "Content-Type: $mime\r\n";
      print $client "Content-Length: " . length($body) . "\r\n";
      print $client "Cache-Control: no-cache\r\n";
      print $client "Connection: close\r\n\r\n";
      print $client $body;
    } else {
      print $client "HTTP/1.1 404 Not Found\r\n";
      print $client "Content-Type: text/plain\r\nConnection: close\r\n\r\n";
      print $client "404 Not Found: $path";
    }
  }
  close $client;
}

sub send_500 {
  my $c = shift;
  print $c "HTTP/1.1 500 Internal Server Error\r\nConnection: close\r\n\r\n";
}

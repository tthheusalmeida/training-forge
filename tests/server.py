"""Servidor estático dos testes. Igual ao `python -m http.server`, com uma fila de conexões maior:
com a fila padrão (5), os vários scripts da página às vezes estouram o limite e a página não abre.
Uso: python tests/server.py <porta> <pasta>
"""
import functools
import http.server
import sys


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128


if __name__ == '__main__':
    port, directory = int(sys.argv[1]), sys.argv[2]
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=directory)
    Server(('127.0.0.1', port), handler).serve_forever()

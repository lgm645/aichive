"""Owned loopback TCP receiver with an explicit small OS receive buffer.

Node Socket.pause() alone leaves Windows TCP auto-tuning unconstrained. This
fixture bounds the actual receive window before connect, then waits for the
test to request a drain or abort. It never outputs response bytes or tokens.
"""
import hashlib
import ctypes
import json
import re
import socket
import sys
from urllib.parse import urlparse

target = urlparse(sys.argv[1])
assert target.scheme == "http" and target.hostname == "localhost"
assert target.port in (33100, 33101) and not target.query
assert re.fullmatch(r"/qna/evidence/[0-9a-f-]{36}", target.path)
connection = socket.socket(socket.AF_INET6, socket.SOCK_STREAM)
connection.setsockopt(socket.SOL_SOCKET, socket.SO_RCVBUF, 4096)
connection.settimeout(20)
connection.connect(("::1", target.port))
connection.sendall((f"GET {target.path} HTTP/1.1\r\nHost: {target.netloc}\r\nConnection: close\r\n\r\n").encode("ascii"))
print(json.dumps({"ready": True, "receiveBuffer": connection.getsockopt(socket.SOL_SOCKET, socket.SO_RCVBUF)}), flush=True)
try:
    for line in sys.stdin:
        command = line.strip()
        if command == "peek":
            prefix = connection.recv(4096, socket.MSG_PEEK)
            available = ctypes.c_ulong()
            winsock = ctypes.WinDLL("Ws2_32.dll")
            winsock.ioctlsocket.argtypes = [ctypes.c_size_t, ctypes.c_long, ctypes.POINTER(ctypes.c_ulong)]
            assert winsock.ioctlsocket(connection.fileno(), 0x4004667F, ctypes.byref(available)) == 0
            image_prefix_bytes = 0
            if b"\r\n\r\n" in prefix:
                head, body = prefix.split(b"\r\n\r\n", 1)
                if b"transfer-encoding: chunked" in head.lower():
                    if b"\r\n" in body:
                        size, chunk = body.split(b"\r\n", 1)
                        image_prefix_bytes = min(int(size.split(b";", 1)[0], 16), len(chunk))
                else:
                    image_prefix_bytes = len(body)
            print(json.dumps({"imagePrefixBytes": image_prefix_bytes, "receivedPrefixBytes": len(prefix), "receivedAvailableBytes": available.value, "hasHTTP200": prefix.startswith(b"HTTP/1.1 200")}), flush=True)
        elif command == "drain":
            chunks = []
            while True:
                chunk = connection.recv(65536)
                if not chunk:
                    break
                chunks.append(chunk)
            raw = b"".join(chunks)
            headers, body = raw.split(b"\r\n\r\n", 1)
            if b"transfer-encoding: chunked" in headers.lower():
                decoded = []
                while True:
                    size, body = body.split(b"\r\n", 1)
                    length = int(size.split(b";", 1)[0], 16)
                    if length == 0:
                        break
                    assert len(body) >= length + 2 and body[length:length+2] == b"\r\n"
                    decoded.append(body[:length])
                    body = body[length+2:]
                body = b"".join(decoded)
            print(json.dumps({"bodyBytes": len(body), "sha256": hashlib.sha256(body).hexdigest(), "hasHTTP200": headers.startswith(b"HTTP/1.1 200")}), flush=True)
            break
        elif command == "abort":
            break
        else:
            raise ValueError("Unknown bounded receiver command")
finally:
    connection.close()

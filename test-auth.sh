#!/bin/bash

echo "=== Sign Up ==="
curl -s -X POST http://localhost:3000/api/auth/sign-up/email \
  -H "Content-Type: application/json" \
  -d '{"name":"John","email":"john@example.com","password":"secret123"}' | cat

echo -e "\n\n=== Sign In ==="
curl -s -c /tmp/auth-cookies.txt -X POST http://localhost:3000/api/auth/sign-in/email \
  -H "Content-Type: application/json" \
  -d '{"email":"john@example.com","password":"secret123"}' | cat

echo -e "\n\n=== Get Session ==="
curl -s -b /tmp/auth-cookies.txt http://localhost:3000/api/auth/get-session | cat

echo ""

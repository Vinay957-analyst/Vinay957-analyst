FROM python:3.12-alpine
RUN pip install --no-cache-dir semgrep
WORKDIR /scan
ENTRYPOINT ["semgrep"]

/* ════════════════════════════════════════════════
   OPSBREAKER — INCIDENT DEFINITIONS
   Each incident has: id, category, title, brief,
   difficulty, slaSeconds, systemState, hints,
   steps (for progress panel), tasks (for task tab),
   logs, requiredCommands, solution, randomEvents,
   services, scoring
   ════════════════════════════════════════════════ */

'use strict';

function getFileContent(path) {
  const node = FS && FS.cat ? FS.cat(path) : (FILESYSTEM[path] ? FILESYSTEM[path].content : '') ;
  return node || `cat: ${path}: No such file or directory`;
}

function getDfOutput() {
  return `Filesystem      Size  Used Avail Use% Mounted on
udev            16G     0  16G    0% /dev
tmpfs          3.2G  1.8M  3.2G   1% /run
/dev/sda1      100G   34G   61G  36% /
tmpfs           16G  127M   16G   1% /dev/shm
/dev/sdb1      500G  489G  3.6G  98% /data    ⚠ CRITICAL
/dev/sdc1      200G   88G  101G  47% /ai-edge`;
}

function getDfOutputCritical() {
  return `Filesystem      Size  Used Avail Use% Mounted on
/dev/sda1      100G   34G   61G  36% /
/dev/sdb1      500G  500G    0G 100% /data   ⚠⚠ FULL — 0 bytes free!
/dev/sdc1      200G  188G   2G  99% /ai-edge ⚠ NEAR FULL`;
}

function getDuDataOutput() {
  return `280G\t/data/recordings
120G\t/data/ai-cache
 15G\t/data/models
 85G\t/data/backups
  2G\t/data/tmp`;
}

function getDuRootOutput() {
  return ` 34G\t/usr
  8G\t/var
  2G\t/etc
  1G\t/home
489G\t/data    ⚠ CRITICAL
 88G\t/ai-edge`;
}

function getLsDataOutput() {
  return `total 502G
drwxr-xr-x 8 root  root  4096 Jul 10 09:00 .
drwxr-xr-x 20 root root  4096 Jul  1 00:00 ..
drwxr-xr-x 2 aiops aiops 4096 Jul 10 08:59 ai-cache
drwxr-xr-x 4 aiops aiops 4096 Jul  3 00:00 backups
drwxr-xr-x 2 aiops aiops 4096 Jun  1 00:00 models
drwxr-xr-x 6 aiops aiops 4096 Jul 10 09:01 recordings
drwxr-xr-x 2 root  root  4096 Jul 10 09:02 tmp`;
}

function getDockerDfOutput() {
  return `TYPE           TOTAL   ACTIVE  SIZE      RECLAIMABLE
Images         12      3       18.3GB    14.1GB (77%)
Containers     8       5       2.3GB     1.8GB
Local Volumes  15      8       45.2GB    12.1GB
Build Cache    0       0       0B        0B

⚠ 77% of image storage is reclaimable — run: docker image prune`;
}

function getServiceStatus(name, state, detail) {
  const icon = state === 'ok' || state === 'active' ? '●' : '✗';
  const stateStr = state === 'err' || state === 'failed' ? 'failed' :
                   state === 'warn' || state === 'inactive' ? 'inactive' : 'active';
  return `${icon} ${name}.service - ${name}
   Loaded: loaded (/lib/systemd/system/${name}.service)
   Active: ${stateStr} (${stateStr === 'active' ? 'running' : 'dead'}) since ${new Date().toISOString()}
  Process: ExecStart=/usr/sbin/${name} (code=${stateStr === 'failed' ? 'exited, status=1/FAILURE' : 'started'})
  
  Detail: ${detail || 'No additional info'}
  
Jul 10 09:02:01 edge-server systemd[1]: ${stateStr === 'failed' ? `${name}.service: Main process exited` : `Started ${name}.service`}`;
}

function getJournalOutput(service) {
  return `-- Logs begin at Mon 2024-07-08 00:00:01 UTC --
Jul 10 08:22:01 edge-server ${service}[18500]: INFO  Starting AI inference pipeline
Jul 10 08:22:02 edge-server ${service}[18500]: ERROR Cannot create frame buffer: No space left on device (/data)
Jul 10 08:22:02 edge-server ${service}[18500]: ERROR Disk usage: 98.2% — minimum required: 85%
Jul 10 08:22:03 edge-server ${service}[18500]: FATAL Shutting down — disk full
Jul 10 08:22:03 edge-server systemd[1]: ${service}.service: Main process exited, code=exited, status=1/FAILURE
Jul 10 08:22:03 edge-server systemd[1]: ${service}.service: Failed with result 'exit-code'`;
}

function getPsAuxOutput() {
  return `USER       PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND
root         1  0.0  0.0  225464  9320 ?        Ss   Jul09   0:02 /sbin/init
root      1231  0.0  0.1  812804 36400 ?        Ssl  Jul09   0:15 containerd
root      1234  0.0  0.1  932084 44328 ?        Ssl  Jul09   0:12 dockerd
aiops    18821 45.2 28.5 2097152 1887436 ? Sl  09:01   1:22 python3 /ai-edge/pipelines/ai-model-loader
aiops    18822 22.1  8.2  524288  543210 ? Sl  09:01   0:33 python3 /ai-edge/pipelines/inference-worker
aiops    18823 22.3  8.1  524288  536870 ? Sl  09:01   0:31 python3 /ai-edge/pipelines/inference-worker
nginx    19001  0.1  0.2  184664  13312 ?        S    Jul09   0:08 nginx: worker process`;
}

function getPsAuxMemOutput() {
  return `USER       PID %CPU %MEM    VSZ    RSS   COMMAND
aiops    18821 45.2 28.5 2097152 1887436  python3 ai-model-loader  ⚠ MEMORY LEAK
aiops    18822 22.1  8.2  524288  543210  python3 inference-worker
aiops    18823 22.3  8.1  524288  536870  python3 inference-worker
root      1234  0.0  0.1  932084  44328   dockerd
root      1231  0.0  0.1  812804  36400   containerd
nginx    19001  0.1  0.2  184664  13312   nginx: worker`;
}

function getPsAuxCpuOutput() {
  return `USER       PID %CPU %MEM    VSZ    RSS   COMMAND
aiops    18821 45.2 28.5 2097152 1887436  python3 ai-model-loader  ⚠ HIGH CPU
aiops    18823 22.3  8.1  524288  536870  python3 inference-worker
aiops    18822 22.1  8.2  524288  543210  python3 inference-worker
root      1234  0.0  0.1  932084  44328   dockerd
nginx    19001  0.1  0.2  184664  13312   nginx: worker`;
}

function getTopOutput() {
  return `top - 09:02:55 up 14 days, 12:33,  1 user,  load average: 12.45, 11.22, 9.87
Tasks: 189 total,   3 running, 186 sleeping
%Cpu(s): 94.2 us,  3.1 sy,  0.0 ni,  1.8 id,  0.5 wa
MiB Mem : 32768.0 total,   512.0 free, 31744.0 used,   512.0 buff/cache
MiB Swap:  8192.0 total,  2048.0 free,  6144.0 used.   256.0 avail Mem

  PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME COMMAND
18821 aiops     20   0    2.0g   1.8g    128m R  45.2  28.5   1:22.14 ai-model-load ⚠
18823 aiops     20   0  512.0m  512.0m   32m R  22.3   8.1   0:31.02 inference-work
18822 aiops     20   0  512.0m  512.0m   32m S  22.1   8.2   0:33.11 inference-work
 1234 root      20   0  910.0m   43.3m   12m S   0.5   0.1   0:12.14 dockerd`;
}

function getFreeOutput() {
  return `              total        used        free      shared  buff/cache   available
Mem:           31.9G       30.1G       512M       127M       1.3G       256M
Swap:           8.0G        6.0G       2.0G

⚠ Memory at 97% — OOM killer active`;
}

function getOomLogs() {
  return `Jul 10 09:01:44 edge-server kernel: [413801.441] Out of memory: Killed process 18821 (python3) total-vm:2097152kB, anon-rss:1887436kB
Jul 10 09:01:44 edge-server kernel: [413801.442] oom_reaper: reaped process 18821 (python3), now anon-rss:0kB
Jul 10 09:01:45 edge-server kernel: [413802.001] Out of memory: Kill process 18825 (python3) score 847 or sacrifice child
Jul 10 09:01:45 edge-server kernel: [413802.002] Killed process 18825 (python3) total-vm:1048576kB
Jul 10 09:01:46 edge-server kernel: [413803.112] OOM killer: triggered 3 times in last 60 seconds`;
}

function getKernelLogs() {
  return `-- Kernel log --
Jul 10 08:00:01 edge-server kernel: systemd[1]: Started Session 42 of user ops.
Jul 10 09:01:44 edge-server kernel: [413801.441] Out of memory: Killed process 18821 (python3)
Jul 10 09:01:44 edge-server kernel: [413801.442] oom_reaper: reaped process 18821
Jul 10 09:01:45 edge-server kernel: [413802.001] Out of memory: Kill process 18825`;
}

function getModelYaml() {
  return `# AI Edge Model Configuration
model:
  name: yolov8-edge
  version: 2.1.3    # ⚠ Known memory leak — upgrade to 2.0.8 or 2.2.0+
  path: /ai-edge/models/yolov8-edge-v2.1.3.pt
  device: cuda:0
  batch_size: 4
  workers: 2

memory:
  max_buffer_mb: 4096    # ← This limit is not being respected in v2.1.x
  frame_cache_seconds: 30`;
}

function getDockerPsOutput(running) {
  return `CONTAINER ID   IMAGE               COMMAND          CREATED    STATUS          PORTS     NAMES
a1b2c3d4e5f6   nvr-proxy:v2       "nginx -g..."     4 days ago  Up 4 days       80/tcp    nvr-proxy
f1e2d3c4b5a6   nginx:latest       "nginx -g..."     4 days ago  Up 4 days       80,443    nginx-proxy`;
}

function getDockerPsAllOutput() {
  return `CONTAINER ID   IMAGE                  COMMAND          CREATED      STATUS                      NAMES
a1b2c3d4e5f6   nvr-proxy:v2          "nginx -g..."    4 days ago   Up 4 days                   nvr-proxy
b2c3d4e5f6a1   ai-inference:latest   "/app/start..."  2 hours ago  Restarting (1) 12 sec ago  ai-inference-prod ⚠ RESTARTING
c3d4e5f6a1b2   nginx:latest          "nginx -g..."    4 days ago   Up 4 days                   nginx-proxy
d4e5f6a1b2c3   redis:7               "redis-..."      4 days ago   Up 4 days                   redis`;
}

function getDockerCrashLogs() {
  return `2024-07-10T08:22:14.001Z [INFO]  Starting AI Inference Service v2.1.4
2024-07-10T08:22:14.012Z [INFO]  Loading configuration from /app/config/inference.yaml
2024-07-10T08:22:14.023Z [INFO]  Connecting to model registry...
2024-07-10T08:22:14.034Z [FATAL] INFERENCE_MODEL_PATH environment variable not set
2024-07-10T08:22:14.035Z [FATAL] Cannot locate model file — exiting
2024-07-10T08:22:14.036Z [INFO]  Shutdown complete

(container exited with code 1)
(container restarted 12 times — CrashLoopBackOff)`;
}

function getDockerInspect() {
  return `[
  {
    "Id": "b2c3d4e5f6a1...",
    "Name": "/ai-inference-prod",
    "Config": {
      "Image": "ai-inference:latest",
      "Env": [
        "INFERENCE_MODEL_PATH=/models/yolov8n.pt",
        "INFERENCE_WORKERS=4",
        "LOG_LEVEL=INFO"
      ]
    },
    "HostConfig": {
      "Binds": [],        ⚠ NO VOLUMES MOUNTED — /models not mounted!
      "RestartPolicy": {"Name": "unless-stopped"},
      "Memory": 8589934592
    },
    "Mounts": [],
    "RestartCount": 12,
    "State": {
      "Status": "restarting",
      "ExitCode": 1
    }
  }
]`;
}

function getK8sPodsOutput(namespace) {
  if (!namespace) {
    return `Error from server (NotFound): pods in namespace "default" not found
Hint: try -n ai-edge or -A for all namespaces`;
  }
  return `NAME                                    READY   STATUS             RESTARTS   AGE
inference-deployment-7d5f8b-xk9qp      0/1     CrashLoopBackOff   12         45m  ⚠
inference-deployment-7d5f8b-p2l8q      0/1     CrashLoopBackOff   11         45m  ⚠
inference-deployment-7d5f8b-m4n7r      0/1     CrashLoopBackOff   12         45m  ⚠
nvr-proxy-5c8d9f-abc12                 1/1     Running            0          4d
redis-7b6c5d-xyz98                     1/1     Running            0          4d`;
}

function getK8sPodsAll() {
  return `NAMESPACE     NAME                                    READY   STATUS             RESTARTS
ai-edge       inference-deployment-7d5f8b-xk9qp      0/1     CrashLoopBackOff   12   ⚠
ai-edge       inference-deployment-7d5f8b-p2l8q      0/1     CrashLoopBackOff   11   ⚠
ai-edge       nvr-proxy-5c8d9f-abc12                 1/1     Running            0
kube-system   coredns-6d4b75cb6d-abc12               1/1     Running            0
kube-system   kube-proxy-xyz98                       1/1     Running            0`;
}

function getK8sAllOutput() {
  return `NAME                                     READY   STATUS             RESTARTS
pod/inference-deployment-7d5f8b-xk9qp   0/1     CrashLoopBackOff   12   ⚠

NAME                             DESIRED   CURRENT   READY
replicaset.apps/inference-7d5f  3         3         0     ⚠

NAME                                    READY   UP-TO-DATE   AVAILABLE
deployment.apps/inference-deployment    0/3     3            0         ⚠`;
}

function getK8sDescribe() {
  return `Name:         inference-deployment-7d5f8b-xk9qp
Namespace:    ai-edge
Status:       Running (CrashLoopBackOff)

Containers:
  inference:
    Image:          ai-inference:v2.1.4
    State:          Waiting (CrashLoopBackOff)
    Last State:     Terminated (Exit Code: 1, 2m ago)
    Ready:          False
    Restart Count:  12

Conditions:
  Ready    False  ContainersNotReady

Events:
  Warning  BackOff   2m  kubelet  Back-off restarting failed container
  Warning  Failed    2m  kubelet  Error: configmaps "inference-config" not found
  Warning  Failed    3m  kubelet  Error: configmaps "inference-config" not found
  Normal   Pulling   45m kubelet  Pulling image "ai-inference:v2.1.4"
  Normal   Pulled    44m kubelet  Successfully pulled image`;
}

function getK8sCrashLogs() {
  return `2024-07-10T09:00:01Z [INFO]  Starting AI Inference v2.1.4
2024-07-10T09:00:01Z [INFO]  Loading config from ConfigMap: inference-config
2024-07-10T09:00:01Z [FATAL] Failed to get ConfigMap: configmaps "inference-config" not found
2024-07-10T09:00:01Z [FATAL] Cannot start without configuration — exiting
exit status 1`;
}

function getK8sPrevLogs() {
  return `-- Previous container logs --
2024-07-10T08:58:44Z [INFO]  Starting AI Inference v2.1.4
2024-07-10T08:58:44Z [FATAL] Failed to get ConfigMap: configmaps "inference-config" not found
exit status 1
-- (container restarted) --`;
}

function getK8sEvents() {
  return `LAST SEEN   TYPE      REASON               OBJECT                               MESSAGE
2m          Warning   BackOff              pod/inference-7d5f8b-xk9qp          Back-off restarting failed container
2m          Warning   Failed               pod/inference-7d5f8b-xk9qp          Error: configmaps "inference-config" not found
45m         Normal    ScalingReplicaSet    deployment/inference-deployment      Scaled up replica set to 3
45m         Normal    SuccessfulCreate     replicaset/inference-7d5f8b         Created pod: inference-7d5f8b-xk9qp`;
}

function getK8sNodes() {
  return `NAME             STATUS   ROLES           AGE    VERSION
k8s-master       Ready    control-plane   45d    v1.28.3
k8s-worker-01    Ready    worker          45d    v1.28.3
k8s-worker-02    Ready    worker          45d    v1.28.3`;
}

function getIpRouteOutput() {
  return `default via 10.10.0.1 dev eth0 proto dhcp
10.10.0.0/24 dev eth0 proto kernel scope link src 10.10.0.100
192.168.1.0/24 dev eth1 proto kernel scope link src 192.168.1.100`;
}

function getIpAddrOutput() {
  return `1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536
    inet 127.0.0.1/8 scope host lo
2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500
    inet 10.10.0.100/24 brd 10.10.0.255 scope global eth0
3: eth1: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500
    inet 192.168.1.100/24 brd 192.168.1.255 scope global eth1`;
}

function getNmcliOutput() {
  return `eth0: connected to "Production Network"
        "Intel I350"
        ethernet (igb), 00:1A:2B:3C:4D:5E
        ip4 10.10.0.100/24
        gw4 10.10.0.1

eth1: connected to "Management Network"
        ethernet (igb), 00:1A:2B:3C:4D:5F
        ip4 192.168.1.100/24
        gw4 192.168.1.1`;
}

function getArpOutput() {
  return `10.10.0.1   dev eth0 lladdr aa:bb:cc:dd:ee:01 REACHABLE  (gateway)
10.10.0.2   dev eth0 lladdr aa:bb:cc:dd:ee:02 REACHABLE  (nvr-01)
10.10.0.10  dev eth0 lladdr aa:bb:cc:dd:ee:10 REACHABLE  (cam-entrance-01 ✓)
10.10.0.11  dev eth0 lladdr aa:bb:cc:dd:ee:11 REACHABLE  (cam-entrance-02 ✓)
10.10.0.20  dev eth0                           FAILED     (cam-parking-01 ⚠ OFFLINE)
10.10.0.21  dev eth0                           FAILED     (cam-parking-02 ⚠ OFFLINE)
192.168.1.1 dev eth1                           FAILED     (switch-core-01 ⚠ OFFLINE)`;
}

function getPipelineYaml() {
  return `name: Deploy AI Inference
on:
  push:
    tags: ['v*']

jobs:
  build-and-push:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Login to Docker Registry
        uses: docker/login-action@v2
        with:
          username: \${{ secrets.DOCKER_USERNAME }}
          password: \${{ secrets.DOCKER_REGISTRY_TOKEN }}  # ⚠ This secret may have expired

      - name: Build and push
        uses: docker/build-push-action@v4
        with:
          push: true
          tags: myregistry/ai-inference:latest

  deploy:
    needs: build-and-push
    steps:
      - name: Deploy to K8s
        run: |
          kubectl set image deployment/inference-deployment \\
            inference=myregistry/ai-inference:latest -n ai-edge`;
}

function getEC2StatusOutput() {
  return `HTTP/1.1 200 OK
{"status":"available","region":"us-east-1"}
Note: EC2 API is reachable — instance exists but Security Group blocking traffic`;
}

function getDockerFailLogs() {
  return `Jul 10 09:01:55 edge-server dockerd[1234]: Failed to start container: no space left on device
Jul 10 09:01:55 edge-server dockerd[1234]: Error response from daemon: Cannot create container: overlay2 storage: no space left
Jul 10 09:01:56 edge-server systemd[1]: docker.service: Main process exited, code=exited, status=1/FAILURE
Jul 10 09:01:56 edge-server systemd[1]: docker.service: Failed with result 'exit-code'`;
}

function getLinuxDiskLogs() {
  return [
    { level: 'err',  text: 'Jul 10 08:22:03 edge-server ai-inference[18500]: FATAL Shutting down — disk full (/data at 98%)' },
    { level: 'err',  text: 'Jul 10 08:22:02 edge-server kernel: EXT4-fs error (device sdb1): ext4_find_entry: No space left' },
    { level: 'warn', text: 'Jul 10 08:15:11 edge-server ai-inference[18500]: WARNING Disk buffer approaching limit: /data at 94%' },
    { level: 'err',  text: 'Jul 10 09:00:03 edge-server backup-nvr[20103]: ERROR: cannot write to /data/backups — no space left on device' },
    { level: 'info', text: 'Jul 10 07:58:01 edge-server ai-inference[18500]: INFO Model loaded: yolov8-edge-v3 (GPU:0)' },
    { level: 'info', text: 'Jul 10 07:58:02 edge-server ai-inference[18500]: INFO Pipeline started: 8 camera streams active' },
  ];
}

function getMemoryLeakLogs() {
  return [
    { level: 'err',  text: 'Jul 10 09:01:44 edge-server kernel: Out of memory: Killed process 18821 (python3) total-vm:2GB' },
    { level: 'err',  text: 'Jul 10 09:01:45 edge-server kernel: OOM killer triggered 3 times in last 60 seconds' },
    { level: 'warn', text: 'Jul 10 08:55:00 edge-server ai-inference: WARNING Memory usage at 85% — approaching limit' },
    { level: 'info', text: 'Jul 10 07:58:01 edge-server ai-inference: INFO Model loaded: yolov8-edge v2.1.3' },
  ];
}

function getDockerRestartLogs() {
  return [
    { level: 'err',  text: 'Jul 10 08:22:14 edge-server dockerd: container ai-inference-prod restart count: 12' },
    { level: 'err',  text: 'Jul 10 08:22:14 edge-server dockerd: Error: INFERENCE_MODEL_PATH not set' },
    { level: 'warn', text: 'Jul 10 08:22:15 edge-server dockerd: Container health check failed: connection refused' },
    { level: 'info', text: 'Jul 10 07:00:01 edge-server dockerd: Container ai-inference-prod started' },
  ];
}

function getK8sLogs() {
  return [
    { level: 'err',  text: 'Jul 10 09:00:01 kubelet: Failed to get ConfigMap: configmaps "inference-config" not found in namespace "ai-edge"' },
    { level: 'err',  text: 'Jul 10 09:00:01 kubelet: Back-off restarting failed container inference in pod inference-7d5f8b-xk9qp' },
    { level: 'warn', text: 'Jul 10 08:59:30 kubelet: Container inference in pod inference-7d5f8b-xk9qp failed liveness probe' },
    { level: 'info', text: 'Jul 10 08:45:00 kubelet: Successfully pulled image ai-inference:v2.1.4' },
  ];
}

function getDnsLogs() {
  return [
    { level: 'err',  text: 'Jul 10 09:15:00 edge-server systemd-resolved[1234]: Failed to start: address already in use' },
    { level: 'err',  text: 'Jul 10 09:15:01 edge-server dockerd: Failed to resolve registry.hub.docker.com: Name or service not known' },
    { level: 'warn', text: 'Jul 10 09:14:55 edge-server ai-inference: WARNING Cannot reach cloud API: DNS resolution failed' },
    { level: 'err',  text: 'Jul 10 09:14:50 edge-server systemd[1]: systemd-resolved.service: Main process exited, code=exited' },
  ];
}

function getCameraLogs() {
  return [
    { level: 'err',  text: 'Jul 10 08:22:14 edge-server camera-agent: ERROR cam-parking-01 RTSP stream lost (connection timeout 30s)' },
    { level: 'err',  text: 'Jul 10 08:22:30 edge-server camera-agent: ERROR 6/8 cameras offline — switch-core-01 unreachable' },
    { level: 'warn', text: 'Jul 10 08:22:00 edge-server camera-agent: WARN Camera 10.10.0.20 not responding to ping' },
    { level: 'info', text: 'Jul 10 08:00:01 edge-server camera-agent: INFO Camera fleet: 8/8 online' },
  ];
}

function getCICDLogs() {
  return [
    { level: 'err',  text: '2024-07-10T08:30:01Z GitHub Actions: Error: unauthorized: authentication required' },
    { level: 'err',  text: '2024-07-10T08:30:01Z GitHub Actions: docker login failed — DOCKER_REGISTRY_TOKEN invalid' },
    { level: 'warn', text: '2024-07-10T08:29:55Z GitHub Actions: Secret DOCKER_REGISTRY_TOKEN expired 2 days ago' },
    { level: 'info', text: '2024-07-10T08:29:50Z GitHub Actions: Build started for tag v2.1.4' },
  ];
}

function getCloudLogs() {
  return [
    { level: 'err',  text: 'Jul 10 09:01:00 edge-server edge-uploader: ERROR Cannot reach cloud API 54.123.45.67: Connection timed out' },
    { level: 'err',  text: 'Jul 10 09:01:01 edge-server edge-uploader: ERROR Queuing 1247 inference results for retry' },
    { level: 'warn', text: 'Jul 10 08:45:00 edge-server edge-uploader: WARN Cloud API latency elevated: 450ms' },
    { level: 'info', text: 'Jul 10 08:00:00 edge-server edge-uploader: INFO Cloud sync healthy' },
  ];
}

function getOutageLogs() {
  return [
    { level: 'err',  text: 'Jul 10 09:01:56 edge-server systemd: docker.service: Failed — no space left on device' },
    { level: 'err',  text: 'Jul 10 09:01:57 edge-server systemd: nginx.service: Failed — upstream unavailable' },
    { level: 'err',  text: 'Jul 10 09:01:58 edge-server systemd: ai-inference.service: Failed — dependency docker failed' },
    { level: 'err',  text: 'Jul 10 09:01:59 edge-server kernel: EXT4-fs (sdb1): I/O error — disk at 100%' },
    { level: 'warn', text: 'Jul 10 08:45:00 edge-server health-check: WARNING /data at 96% — approaching limit' },
    { level: 'info', text: 'Jul 10 08:00:00 edge-server systemd: All services healthy' },
  ];
}

function getDefaultNetworkState() {
  return {
    nodes: [
      { id: 'internet',    label: 'Internet',    x: 0.5, y: 0.05, status: 'ok',   icon: '🌐' },
      { id: 'gateway',     label: 'Gateway',     x: 0.5, y: 0.22, status: 'ok',   icon: '🔀' },
      { id: 'edge-server', label: 'Edge Server', x: 0.5, y: 0.45, status: 'ok',   icon: '🖥️' },
      { id: 'switch-01',   label: 'Switch-01',   x: 0.25, y: 0.65, status: 'ok',  icon: '🔌' },
      { id: 'switch-02',   label: 'Switch-02',   x: 0.75, y: 0.65, status: 'ok',  icon: '🔌' },
      { id: 'cam-01',      label: 'Cam-01',      x: 0.1,  y: 0.85, status: 'ok',  icon: '📷' },
      { id: 'cam-02',      label: 'Cam-02',      x: 0.25, y: 0.85, status: 'ok',  icon: '📷' },
      { id: 'nvr-01',      label: 'NVR-01',      x: 0.75, y: 0.85, status: 'ok',  icon: '💾' },
    ],
    links: [
      ['internet','gateway'],['gateway','edge-server'],
      ['edge-server','switch-01'],['edge-server','switch-02'],
      ['switch-01','cam-01'],['switch-01','cam-02'],
      ['switch-02','nvr-01'],
    ]
  };
}

function getK8sNetworkState() {
  return {
    nodes: [
      { id: 'k8s-master',    label: 'K8s Master',  x: 0.5,  y: 0.15, status: 'ok',   icon: '☸️' },
      { id: 'worker-01',     label: 'Worker-01',   x: 0.3,  y: 0.4,  status: 'ok',   icon: '🖥️' },
      { id: 'worker-02',     label: 'Worker-02',   x: 0.7,  y: 0.4,  status: 'ok',   icon: '🖥️' },
      { id: 'inference-pod', label: 'inference',   x: 0.3,  y: 0.65, status: 'err',  icon: '⛔' },
      { id: 'nvr-proxy-pod', label: 'nvr-proxy',   x: 0.7,  y: 0.65, status: 'ok',   icon: '✅' },
      { id: 'svc-inference', label: 'inference-svc', x:0.5, y: 0.85, status: 'err',  icon: '⚡' },
    ],
    links: [
      ['k8s-master','worker-01'],['k8s-master','worker-02'],
      ['worker-01','inference-pod'],['worker-02','nvr-proxy-pod'],
      ['inference-pod','svc-inference'],
    ]
  };
}

function getDnsNetworkState() {
  return {
    nodes: [
      { id: 'internet', label: 'Internet', x: 0.5, y: 0.05, status: 'ok',  icon: '🌐' },
      { id: 'dns-ext',  label: '8.8.8.8',  x: 0.8, y: 0.25, status: 'ok',  icon: '🔤' },
      { id: 'gateway',  label: 'Gateway',  x: 0.5, y: 0.35, status: 'ok',  icon: '🔀' },
      { id: 'resolved', label: 'systemd-resolved', x: 0.5, y: 0.6, status: 'err', icon: '⛔' },
      { id: 'edge',     label: 'Edge Server', x: 0.5, y: 0.8, status: 'warn', icon: '⚠️' },
    ],
    links: [
      ['internet','dns-ext'],['internet','gateway'],
      ['gateway','resolved'],['resolved','edge'],
    ]
  };
}

function getCameraNetworkState() {
  return {
    nodes: [
      { id: 'edge',     label: 'Edge Server',  x: 0.5, y: 0.15, status: 'ok',   icon: '🖥️' },
      { id: 'sw-core',  label: 'Switch-Core',  x: 0.25, y: 0.4, status: 'err',  icon: '⛔' },
      { id: 'sw-edge',  label: 'Switch-Edge',  x: 0.75, y: 0.4, status: 'ok',   icon: '🔌' },
      { id: 'cam-p01',  label: 'Cam-Park-01',  x: 0.1, y: 0.7, status: 'err',   icon: '📷' },
      { id: 'cam-p02',  label: 'Cam-Park-02',  x: 0.25, y: 0.7, status: 'err',  icon: '📷' },
      { id: 'cam-e01',  label: 'Cam-Entr-01',  x: 0.65, y: 0.7, status: 'ok',   icon: '📷' },
      { id: 'cam-e02',  label: 'Cam-Entr-02',  x: 0.85, y: 0.7, status: 'ok',   icon: '📷' },
    ],
    links: [
      ['edge','sw-core'],['edge','sw-edge'],
      ['sw-core','cam-p01'],['sw-core','cam-p02'],
      ['sw-edge','cam-e01'],['sw-edge','cam-e02'],
    ]
  };
}

function getCloudNetworkState() {
  return {
    nodes: [
      { id: 'internet', label: 'Internet', x: 0.5, y: 0.1, status: 'ok',  icon: '🌐' },
      { id: 'edge',     label: 'Edge Server', x: 0.3, y: 0.4, status: 'ok',  icon: '🖥️' },
      { id: 'ec2',      label: 'EC2 Instance', x: 0.7, y: 0.4, status: 'err', icon: '⛔' },
      { id: 'sg',       label: 'Security Group', x: 0.7, y: 0.65, status: 'err', icon: '🔒' },
    ],
    links: [
      ['internet','edge'],['internet','ec2'],
      ['ec2','sg'],
    ]
  };
}

function getOutageNetworkState() {
  return {
    nodes: [
      { id: 'internet', label: 'Internet', x: 0.5, y: 0.1, status: 'ok', icon: '🌐' },
      { id: 'edge',     label: 'Edge Server', x: 0.5, y: 0.35, status: 'err', icon: '⛔' },
      { id: 'docker',   label: 'Docker', x: 0.3, y: 0.6, status: 'err', icon: '🐳' },
      { id: 'ai',       label: 'AI Pipeline', x: 0.7, y: 0.6, status: 'err', icon: '⛔' },
      { id: 'disk',     label: 'DISK FULL', x: 0.5, y: 0.8, status: 'err', icon: '💾' },
    ],
    links: [
      ['edge','docker'],['edge','ai'],
      ['docker','disk'],['ai','disk'],
    ]
  };
}
// ════════════════════════════════════════════════
// HELPER FUNCTIONS — Git incidents
// ════════════════════════════════════════════════

function getGitMergeConflictStatus() {
  return `On branch main
Your branch and 'origin/main' have diverged,
and have 2 and 3 different commits each, respectively.

You have unmerged paths.
  (fix conflicts and run "git commit")
  (use "git merge --abort" to abort the merge)

Unmerged paths:
  (use "git add <file>..." to mark resolution)
	both modified:   config/production.yaml

no changes added to commit (use "git add" and/or "git commit -a")`;
}

function getGitMergeConflictDiff() {
  return `diff --cc config/production.yaml
index a1b2c3d,d4e5f6a..0000000
--- a/config/production.yaml
+++ b/config/production.yaml
@@@ -12,8 -12,8 +12,14 @@@
  database:
    host: db-primary.prod.internal
<<<<<<< HEAD
    pool_size: 25
    timeout: 30
=======
    pool_size: 50
    timeout: 60
>>>>>>> feature/scale-db
    ssl: true
    retry: 3`;
}

function getGitDetachedLog() {
  return `* e4f5a6b (HEAD) fix: critical hotfix for auth bypass
* d3c2b1a add rate limiting to API
* c2b1a0f refactor: session handling
* b1a0f9e (origin/main, main) chore: update dependencies
* a0f9e8d feat: add monitoring endpoint`;
}

// ════════════════════════════════════════════════
// HELPER FUNCTIONS — Database incidents
// ════════════════════════════════════════════════

function getMysqlProcesslist() {
  return `+----+------+-----------------+--------+---------+------+-------+------------------+
| Id | User | Host            | db     | Command | Time | State | Info             |
+----+------+-----------------+--------+---------+------+-------+------------------+
|  1 | app  | 10.0.0.5:34120  | appdb  | Sleep   | 3600 | NULL  | NULL             |
|  2 | app  | 10.0.0.5:34121  | appdb  | Sleep   | 3599 | NULL  | NULL             |
|  3 | app  | 10.0.0.5:34122  | appdb  | Sleep   | 3580 | NULL  | NULL             |
| ... 147 more sleeping connections ...                                            |
| 150| app  | 10.0.0.5:35200  | appdb  | Query   |    0 | init  | SELECT 1         |
+----+------+-----------------+--------+---------+------+-------+------------------+
150 rows in set (0.00 sec)

WARNING: max_connections = 151, current connections = 150 (99.3% used)`;
}

function getMysqlSlaveStatus() {
  return `*************************** 1. row ***************************
             Slave_IO_Running: Yes
            Slave_SQL_Running: Yes
              Master_Log_File: mysql-bin.000042
          Read_Master_Log_Pos: 98432156
             Relay_Log_File: relay-bin.000038
              Relay_Log_Pos: 45210
      Relay_Master_Log_File: mysql-bin.000039
           Seconds_Behind_Master: 3847
                Last_IO_Errno: 0
               Last_SQL_Errno: 0
              Last_SQL_Error:
    Exec_Master_Log_Pos: 12045678

WARNING: Replica is 3847 seconds (1h 4m) behind primary!
WARNING: Relay log file is 3 binlogs behind master!`;
}

// ════════════════════════════════════════════════
// HELPER FUNCTIONS — Ansible incidents
// ════════════════════════════════════════════════

function getAnsibleSSHError() {
  return `PLAY [Deploy application to web servers] ***************************************

TASK [Gathering Facts] *********************************************************
fatal: [web-01]: UNREACHABLE! => {"changed": false, "msg": "Failed to connect to the host via ssh: Permission denied (publickey).", "unreachable": true}
fatal: [web-02]: UNREACHABLE! => {"changed": false, "msg": "Failed to connect to the host via ssh: Permission denied (publickey).", "unreachable": true}
fatal: [web-03]: UNREACHABLE! => {"changed": false, "msg": "Failed to connect to the host via ssh: Permission denied (publickey).", "unreachable": true}

PLAY RECAP *********************************************************************
web-01                     : ok=0    changed=0    unreachable=1    failed=0
web-02                     : ok=0    changed=0    unreachable=1    failed=0
web-03                     : ok=0    changed=0    unreachable=1    failed=0`;
}

function getAnsibleUndefinedVarError() {
  return `PLAY [Configure monitoring agents] *********************************************

TASK [Gathering Facts] *********************************************************
ok: [monitor-01]
ok: [monitor-02]

TASK [Install monitoring agent] ************************************************
ok: [monitor-01]
ok: [monitor-02]

TASK [Configure agent with API key] ********************************************
fatal: [monitor-01]: FAILED! => {"msg": "The task includes an option with an undefined variable. The error was: 'monitoring_api_key' is undefined. 'monitoring_api_key' is undefined\\n\\nThe error appears to be in '/etc/ansible/roles/monitoring/tasks/main.yml': line 15, column 5"}
fatal: [monitor-02]: FAILED! => {"msg": "The task includes an option with an undefined variable. The error was: 'monitoring_api_key' is undefined."}

PLAY RECAP *********************************************************************
monitor-01                 : ok=2    changed=0    unreachable=0    failed=1
monitor-02                 : ok=2    changed=0    unreachable=0    failed=1`;
}

// ════════════════════════════════════════════════
// HELPER FUNCTIONS — Terraform incidents
// ════════════════════════════════════════════════

function getTerraformStateLockError() {
  return `Acquiring state lock. This may take a few moments...

Error: Error acquiring the state lock

Error message: ConditionalCheckFailedException: The conditional request failed
Lock Info:
  ID:        a1b2c3d4-e5f6-7890-abcd-ef1234567890
  Path:      terraform-state-prod/global/s3/terraform.tfstate
  Operation: OperationTypeApply
  Who:       jenkins@ci-runner-03
  Version:   1.5.7
  Created:   2026-07-13 14:30:22.123456 +0000 UTC
  Info:

Terraform acquires a state lock to protect the state from being
written by multiple users at the same time. Please resolve the
issue above and try again.

To "force-unlock" the current lock, run:
  terraform force-unlock a1b2c3d4-e5f6-7890-abcd-ef1234567890`;
}

function getTerraformDriftPlan() {
  return `aws_instance.web_server: Refreshing state... [id=i-0abc123def456]
aws_security_group.web_sg: Refreshing state... [id=sg-0def789abc123]
aws_db_instance.primary: Refreshing state... [id=mydb-primary]

Note: Objects have changed outside of Terraform

Terraform detected the following changes made outside of Terraform
since the last "terraform apply":

  # aws_security_group.web_sg has been changed
  ~ resource "aws_security_group" "web_sg" {
        id   = "sg-0def789abc123"
        name = "web-sg"
      + ingress {
          + cidr_blocks = ["0.0.0.0/0"]
          + from_port   = 22
          + protocol    = "tcp"
          + to_port     = 22
        }
    }

  # aws_instance.web_server has been changed
  ~ resource "aws_instance" "web_server" {
        id            = "i-0abc123def456"
      ~ instance_type = "t3.medium" -> "t3.xlarge"
    }

Plan: 0 to add, 2 to change, 0 to destroy.

WARNING: Infrastructure has drifted from Terraform state!`;
}

// ════════════════════════════════════════════════
// HELPER FUNCTIONS — Monitoring incidents
// ════════════════════════════════════════════════

function getPrometheusTargets() {
  return `scrape_configs:
  - job_name: 'node-exporter'
    static_configs:
      - targets: ['localhost:9100']
    scrape_interval: 15s

  - job_name: 'app-metrics'
    static_configs:
      - targets: ['app-server:9090']
    scrape_interval: 15s

Active Targets:
  node-exporter (localhost:9100)    - UP     last scrape: 5s ago
  app-metrics   (app-server:9090)  - DOWN   last scrape: error

Error: Get "http://app-server:9090/metrics": dial tcp 10.0.0.15:9090: connect: connection refused`;
}

function getAlertmanagerStatus() {
  return `alertmanager:
  config:
    route:
      receiver: 'slack-notifications'
      group_wait: 30s
      group_interval: 5m
      repeat_interval: 4h

    receivers:
      - name: 'slack-notifications'
        slack_configs:
          - api_url: 'https://hooks.slack.com/services/T00000/B00000/XXXXXXX'
            channel: '#alerts'
            send_resolved: true

  status: active
  cluster:
    status: ready
    peers: 1

WARNING: Last alert notification sent: 3 days ago
WARNING: 12 alerts currently FIRING but 0 notifications sent!
WARNING: Check Alertmanager routing and receiver configuration`;
}

// ════════════════════════════════════════════════
// HELPER FUNCTIONS — Security incidents
// ════════════════════════════════════════════════

function getSSHBruteforceLog() {
  return `Jul 14 03:22:01 prod-server sshd[28401]: Failed password for root from 185.234.219.47 port 44820 ssh2
Jul 14 03:22:02 prod-server sshd[28402]: Failed password for root from 185.234.219.47 port 44821 ssh2
Jul 14 03:22:03 prod-server sshd[28403]: Failed password for admin from 185.234.219.47 port 44822 ssh2
Jul 14 03:22:04 prod-server sshd[28404]: Failed password for ubuntu from 185.234.219.47 port 44823 ssh2
Jul 14 03:22:05 prod-server sshd[28405]: Failed password for root from 185.234.219.47 port 44824 ssh2
Jul 14 03:22:06 prod-server sshd[28406]: Failed password for deploy from 185.234.219.47 port 44825 ssh2
Jul 14 03:22:07 prod-server sshd[28407]: Failed password for root from 185.234.219.47 port 44826 ssh2
... (2847 more failed attempts from 185.234.219.47 in the last hour)
Jul 14 03:22:08 prod-server sshd[28408]: Failed password for root from 91.121.87.18 port 55901 ssh2
Jul 14 03:22:09 prod-server sshd[28409]: Failed password for root from 91.121.87.18 port 55902 ssh2

SUMMARY: 3124 failed login attempts in the last hour from 2 IPs:
  185.234.219.47 - 2847 attempts (brute force)
  91.121.87.18   -  277 attempts (brute force)`;
}

function getTLSCertCheck() {
  return `CONNECTED(00000003)
depth=0 CN = app.example.com
verify error:num=10:certificate has expired
notAfter=Jul 12 23:59:59 2026 GMT
---
Certificate chain
 0 s:CN = app.example.com
   i:C = US, O = Let's Encrypt, CN = R3
   a:PKEY: rsaEncryption, 2048 (bit); sigalg: RSA-SHA256
   v:NotBefore: Apr 13 00:00:00 2026 GMT
      NotAfter : Jul 12 23:59:59 2026 GMT  *** EXPIRED ***
---
SSL handshake has read 3145 bytes and written 392 bytes
Verification error: certificate has expired
---
ERROR: Certificate expired 2 days ago!`;
}

// ════════════════════════════════════════════════
// HELPER FUNCTIONS — DNS/LB incidents
// ════════════════════════════════════════════════

function getDNSWrongRecordDig() {
  return `;; ANSWER SECTION:
app.example.com.    300    IN    A    10.0.1.50

;; Query time: 12 msec
;; SERVER: 8.8.8.8#53(8.8.8.8)

WARNING: 10.0.1.50 is the OLD server IP!
The new server IP after migration is 10.0.2.100
Users are being routed to the decommissioned server.`;
}

function getHAProxyStatus() {
  return `# pxname,svname,status,weight,act,chkfail,chkdown,lastchg,downtime
app-backend,web-01,DOWN,1,1,12,4,45,3600,"Layer4 timeout"
app-backend,web-02,DOWN,1,1,15,5,30,3600,"Layer4 timeout"
app-backend,web-03,DOWN,1,1,10,3,60,3600,"Layer4 timeout"
app-backend,BACKEND,DOWN,0,0,0,0,30,3600,""

WARNING: All 3 backends are DOWN!
Health check: GET /health on port 8080
All servers failing Layer4 timeout (connection refused)`;
}

// ════════════════════════════════════════════════
// HELPER FUNCTIONS — Extra incidents
// ════════════════════════════════════════════════

function getIptablesRules() {
  return `Chain INPUT (policy ACCEPT)
num  target     prot opt source               destination
1    ACCEPT     all  --  anywhere             anywhere             state RELATED,ESTABLISHED
2    ACCEPT     tcp  --  anywhere             anywhere             tcp dpt:ssh
3    DROP       tcp  --  anywhere             anywhere             tcp dpt:8080
4    DROP       tcp  --  anywhere             anywhere             tcp dpt:8443
5    ACCEPT     all  --  localhost            localhost

Chain FORWARD (policy DROP)
Chain OUTPUT (policy ACCEPT)

NOTE: Rules 3 and 4 are DROPPING traffic to application ports 8080 and 8443!`;
}

function getDockerComposePs() {
  return `NAME                SERVICE     STATUS          PORTS
myapp-web-1         web         Up 2 minutes    0.0.0.0:80->80/tcp
myapp-api-1         api         Up 2 minutes    8080/tcp
myapp-db-1          db          Up 2 minutes    5432/tcp
myapp-redis-1       redis       Up 2 minutes    6379/tcp

$ docker network ls
NETWORK ID     NAME              DRIVER    SCOPE
a1b2c3d4e5f6   bridge            bridge    local
f6e5d4c3b2a1   host              host      local
1234abcd5678   myapp_default     bridge    local
9876fedc5432   legacy_network    bridge    local

WARNING: 'api' service is on 'legacy_network', other services are on 'myapp_default'!`;
}

function getK8sServiceEndpoints() {
  return `NAME              TYPE        CLUSTER-IP      EXTERNAL-IP   PORT(S)    AGE
inference-svc     ClusterIP   10.96.45.123    <none>        8080/TCP   30d

Name:         inference-svc
Namespace:    production
Labels:       app=inference
Selector:     app=inference-api
Type:         ClusterIP
IP:           10.96.45.123
Port:         http  8080/TCP
Endpoints:    <none>

WARNING: Service has NO endpoints! Selector 'app=inference-api' matches 0 pods.
Pod labels show 'app=inference' (not 'app=inference-api').`;
}

function getCICDTimeoutLog() {
  return `[2026-07-14T08:00:01Z] Pipeline #1847 started
[2026-07-14T08:00:02Z] Stage: checkout .............. OK (3s)
[2026-07-14T08:00:05Z] Stage: install-deps .......... OK (45s)
[2026-07-14T08:00:50Z] Stage: build
[2026-07-14T08:00:51Z]   Compiling src/main.rs ...
[2026-07-14T08:05:51Z]   Still compiling ... (5 minutes elapsed)
[2026-07-14T08:10:51Z]   Still compiling ... (10 minutes elapsed)
[2026-07-14T08:15:51Z]   ERROR: Build stage exceeded timeout of 15 minutes
[2026-07-14T08:15:51Z]   Possible causes:
[2026-07-14T08:15:51Z]     - Insufficient runner resources (current: 2 CPU, 4GB RAM)
[2026-07-14T08:15:51Z]     - Missing build cache
[2026-07-14T08:15:51Z]     - Dependency resolution loop
[2026-07-14T08:15:52Z] Pipeline #1847 FAILED (timeout after 15m51s)

Runner info: shared-runner-small (2 vCPU, 4GB RAM, no cache)
Previous successful build: Pipeline #1840 on dedicated-runner-large (8 vCPU, 16GB, cache enabled) - 4m 12s`;
}

function getS3AccessDenied() {
  return `An error occurred (AccessDenied) when calling the GetObject operation:
  User: arn:aws:iam::123456789012:role/app-role is not authorized to perform:
  s3:GetObject on resource: "arn:aws:s3:::prod-data-bucket/reports/*"

Current bucket policy denies access from role 'app-role'.
Previous policy allowed access. Policy was modified 2 hours ago.

Bucket: prod-data-bucket
Region: us-east-1
Last policy change: 2026-07-14T06:00:00Z by user admin@company.com`;
}

const INCIDENTS = [

  // ════════════════════════════════
  // LINUX — DISK FULL
  // ════════════════════════════════
  {
    id: 'linux-disk-full',
    category: 'linux-basics',
    categoryIcon: '🐧',
    title: 'CRITICAL: AI Pipeline Down — Disk Full',
    difficulty: ['junior','mid','senior','oncall'],
    slaSeconds: 300,
    brief: `The AI inference pipeline has stopped processing camera streams. All 8 cameras are offline. The monitoring system reports disk errors. Find and fix the root cause before SLA breach.`,
    systemState: {
      cpu: 22, mem: 68, disk: 98, net: 45,
      services: [
        { name: 'ai-inference', status: 'err' },
        { name: 'docker',       status: 'ok' },
        { name: 'nginx',        status: 'ok' },
        { name: 'nvr-proxy',    status: 'warn' },
      ]
    },
    hints: [
      'Start by checking disk usage with df -h',
      'The /data partition is the AI frame buffer location',
      'Docker images can accumulate — try docker system df',
      'Use du -sh /data/* to find the largest directories',
    ],
    steps: [
      { id: 's1', text: 'Check disk usage across all mounts' },
      { id: 's2', text: 'Identify which directory is consuming space' },
      { id: 's3', text: 'Diagnose root cause of disk consumption' },
      { id: 's4', text: 'Free disk space (choose correct action)' },
      { id: 's5', text: 'Verify AI pipeline restarts' },
    ],
    tasks: [
      {
        id: 't1',
        step: 's3',
        type: 'multiple-choice',
        question: 'After running `df -h`, you see /data is at 98%. What should you investigate FIRST?',
        options: [
          { text: 'Restart the ai-inference service immediately', correct: false },
          { text: 'Check what is consuming space in /data with du', correct: true },
          { text: 'Reboot the server to clear tmp files', correct: false },
          { text: 'Expand the disk volume immediately', correct: false },
        ],
        explanation: 'Always diagnose before acting. Use `du -sh /data/*` to find the space hog.'
      },
      {
        id: 't2',
        step: 's4',
        type: 'multiple-choice',
        question: 'You find /data/ai-cache is 120GB and /data/recordings holds 280GB of files older than 30 days. What is the safest immediate action?',
        options: [
          { text: 'rm -rf /data/*  (clear everything)', correct: false },
          { text: 'docker system prune -af  (remove all docker data)', correct: false },
          { text: 'find /data/recordings -mtime +7 -delete && rm -rf /data/ai-cache/*', correct: true },
          { text: 'truncate -s 0 /var/log/syslog', correct: false },
        ],
        explanation: 'Surgically remove old recordings and clear the AI cache — the safest way to recover space.'
      },
      {
        id: 't3',
        step: 's5',
        type: 'multiple-choice',
        question: 'After clearing space, disk is at 45%. What prevents this from happening again?',
        options: [
          { text: 'Add a cron job to run cleanup-disk.sh daily', correct: true },
          { text: 'Increase the disk size in /etc/fstab', correct: false },
          { text: 'Set ulimit on all processes', correct: false },
          { text: 'Disable AI inference logging', correct: false },
        ],
        explanation: 'Automate disk cleanup with cron. Review /opt/scripts/cleanup-disk.sh — it already exists!'
      }
    ],
    requiredCommands: ['df', 'du', 'find', 'docker system df', 'systemctl', 'rm'],
    diagnosticCommands: {
      'df':              { output: getDfOutput(), scores: 20, step: 's1' },
      'df -h':           { output: getDfOutput(), scores: 20, step: 's1' },
      'df -h /data':     { output: 'Filesystem      Size  Used Avail Use% Mounted on\n/dev/sdb1       500G  489G  3.6G  98% /data', scores: 25, step: 's1' },
      'du -sh /data/*':  { output: getDuDataOutput(), scores: 25, step: 's2' },
      'du -sh /*':       { output: getDuRootOutput(), scores: 20 },
      'du -sh /data/recordings': { output: '280G\t/data/recordings', scores: 20 },
      'du -sh /data/ai-cache':   { output: '120G\t/data/ai-cache', scores: 20, step: 's2' },
      'docker system df': { output: getDockerDfOutput(), scores: 20, step: 's3' },
      'ls /data':        { output: 'ai-cache  backups  models  recordings  tmp', scores: 10 },
      'ls -lh /data':    { output: getLsDataOutput(), scores: 15 },
      'cat /var/log/ai-edge/inference.log': { output: getFileContent('/var/log/ai-edge/inference.log'), scores: 20 },
      'cat /var/log/syslog': { output: getFileContent('/var/log/syslog'), scores: 15 },
      'systemctl status ai-inference': { output: getServiceStatus('ai-inference','failed','Main process exited, code=killed, status=1/FAILURE\n  disk full error detected in pipeline'), scores: 20 },
      'journalctl -u ai-inference': { output: getJournalOutput('ai-inference'), scores: 20 },
    },
    fixCommands: {
      'find /data/recordings -mtime +7 -delete': { message: 'Removed 280GB of old recordings!', freesDisk: 50, step: 's4' },
      'rm -rf /data/ai-cache/*':                 { message: 'Cleared AI frame cache (120GB freed)', freesDisk: 22, step: 's4' },
      'bash /opt/scripts/cleanup-disk.sh':       { message: 'Cleanup script executed — disk freed', freesDisk: 40, step: 's4' },
      'systemctl restart ai-inference':          { message: 'AI inference restarted successfully!', step: 's5', resolvesAfterFix: true },
      'docker system prune -f':                  { message: 'Docker cleaned up (8.2GB freed)', freesDisk: 8 },
    },
    logs: getLinuxDiskLogs(),
    networkState: getDefaultNetworkState(),
    tools: ['df','du','find','rm','docker','systemctl','journalctl'],
    xpReward: 350,
    tags: ['disk','linux','ai-edge','storage']
  },

  // ════════════════════════════════
  // LINUX — HIGH CPU / MEMORY LEAK
  // ════════════════════════════════
  {
    id: 'linux-memory-leak',
    category: 'linux-basics',
    categoryIcon: '🐧',
    title: 'CRITICAL: OOM Killer Destroying AI Workers',
    difficulty: ['mid','senior','oncall'],
    slaSeconds: 240,
    brief: `The OOM killer is repeatedly terminating AI worker processes. CPU is at 94% and memory at 97%. The inference pipeline keeps restarting and falling over. Identify the leak and stabilize the system.`,
    systemState: {
      cpu: 94, mem: 97, disk: 45, net: 30,
      services: [
        { name: 'ai-inference', status: 'warn' },
        { name: 'python3-workers', status: 'err' },
        { name: 'docker',       status: 'ok' },
        { name: 'nginx',        status: 'ok' },
      ]
    },
    hints: [
      'Use ps aux --sort=-%mem to find the memory hog',
      'Check journalctl -k | grep -i "oom" for OOM killer events',
      'The AI model loader has a known memory leak in version 2.1.x',
      'After killing the leaky process, check the model version in /ai-edge/config/'
    ],
    steps: [
      { id: 's1', text: 'Identify top memory consumers' },
      { id: 's2', text: 'Find OOM killer events in kernel logs' },
      { id: 's3', text: 'Kill the leaking process safely' },
      { id: 's4', text: 'Identify root cause (model version bug)' },
      { id: 's5', text: 'Apply fix and verify system stability' },
    ],
    tasks: [
      {
        id: 't1',
        step: 's3',
        type: 'multiple-choice',
        question: 'Which command gives you the fastest view of top memory-consuming processes?',
        options: [
          { text: 'cat /proc/meminfo', correct: false },
          { text: 'ps aux --sort=-%mem | head -20', correct: true },
          { text: 'df -h', correct: false },
          { text: 'netstat -tulpn', correct: false },
        ]
      },
      {
        id: 't2',
        step: 's4',
        type: 'multiple-choice',
        question: 'You find "ai-model-loader" is using 28GB RAM and growing. What should you do first?',
        options: [
          { text: 'kill -9 $(pgrep ai-model-loader)', correct: false },
          { text: 'Reboot the server immediately', correct: false },
          { text: 'kill -TERM $(pgrep ai-model-loader) then check if it cleans up', correct: true },
          { text: 'Increase swap space', correct: false },
        ],
        explanation: 'Always try SIGTERM first — it allows graceful shutdown. Use -9 only if it hangs.'
      },
      {
        id: 't3',
        step: 's5',
        type: 'multiple-choice',
        question: 'The memory leak is traced to yolov8-edge model loader v2.1.3. The fix is:',
        options: [
          { text: 'Restart the server on a schedule', correct: false },
          { text: 'Pin memory with cgroups and monitor', correct: false },
          { text: 'Roll back to v2.0.8 via the model config and redeploy', correct: true },
          { text: 'Add more RAM to the server', correct: false },
        ]
      }
    ],
    requiredCommands: ['ps','top','htop','free','kill','journalctl'],
    diagnosticCommands: {
      'ps aux':               { output: getPsAuxOutput(), scores: 15 },
      'ps aux --sort=-%mem':  { output: getPsAuxMemOutput(), scores: 25, step: 's1' },
      'ps aux --sort=-%cpu':  { output: getPsAuxCpuOutput(), scores: 25, step: 's1' },
      'top':                  { output: getTopOutput(), scores: 20, step: 's1' },
      'htop':                 { output: '[htop mode] Use top instead in this terminal. Showing top output:\n\n' + getTopOutput(), scores: 20, step: 's1' },
      'free -h':              { output: getFreeOutput(), scores: 20 },
      'free -m':              { output: getFreeOutput(), scores: 15 },
      'cat /proc/meminfo':    { output: getFileContent('/proc/meminfo'), scores: 10 },
      'journalctl -k | grep oom': { output: getOomLogs(), scores: 30, step: 's2' },
      'journalctl -k':        { output: getKernelLogs(), scores: 20 },
      'dmesg | grep oom':     { output: getOomLogs(), scores: 25, step: 's2' },
      'dmesg | grep -i kill': { output: getOomLogs(), scores: 20, step: 's2' },
      'cat /var/log/syslog':  { output: getFileContent('/var/log/syslog'), scores: 10 },
      'pgrep -a ai':          { output: '18821 /usr/bin/python3 /ai-edge/pipelines/ai-model-loader --config /ai-edge/config/model.yaml\n18822 /usr/bin/python3 /ai-edge/pipelines/inference-worker\n18823 /usr/bin/python3 /ai-edge/pipelines/inference-worker', scores: 20 },
    },
    fixCommands: {
      'kill -TERM 18821':       { message: 'Sent SIGTERM to ai-model-loader (18821)', step: 's3' },
      'kill 18821':             { message: 'Sent SIGTERM to ai-model-loader (18821)', step: 's3' },
      'kill -9 18821':          { message: 'Force killed ai-model-loader (18821) — memory freed', step: 's3', freesMem: 60 },
      'cat /ai-edge/config/model.yaml': { output: getModelYaml(), scores: 20, step: 's4' },
      'systemctl restart ai-inference': { message: 'AI inference restarted — monitoring memory...', step: 's5', resolvesAfterFix: true },
    },
    logs: getMemoryLeakLogs(),
    networkState: getDefaultNetworkState(),
    tools: ['ps','top','free','kill','journalctl','dmesg','pgrep'],
    xpReward: 400,
    tags: ['memory','cpu','linux','oom','performance']
  },

  // ════════════════════════════════
  // DOCKER — CONTAINER CRASH LOOP
  // ════════════════════════════════
  {
    id: 'docker-restart-loop',
    category: 'docker',
    categoryIcon: '🐳',
    title: 'CRITICAL: AI Container in Restart Loop',
    difficulty: ['junior','mid','senior','oncall'],
    slaSeconds: 270,
    brief: `The AI inference container "ai-inference-prod" is in a restart loop. It starts, crashes within 5 seconds, and repeats. Cameras are receiving no inference results. Diagnose and fix before the SLA expires.`,
    systemState: {
      cpu: 45, mem: 58, disk: 45, net: 50,
      services: [
        { name: 'docker',          status: 'ok' },
        { name: 'ai-inference-prod', status: 'err' },
        { name: 'nginx',           status: 'ok' },
        { name: 'containerd',      status: 'ok' },
      ]
    },
    hints: [
      'Use docker ps -a to see all containers including stopped ones',
      'docker logs ai-inference-prod will show the error',
      'Check if an environment variable is missing in the container config',
      'The INFERENCE_MODEL_PATH env var might be pointing to a non-existent file'
    ],
    steps: [
      { id: 's1', text: 'List all containers and check status' },
      { id: 's2', text: 'Examine container logs for crash reason' },
      { id: 's3', text: 'Inspect container configuration' },
      { id: 's4', text: 'Identify and fix the root cause' },
      { id: 's5', text: 'Restart and verify container stability' },
    ],
    tasks: [
      {
        id: 't1',
        step: 's3',
        type: 'multiple-choice',
        question: 'What does the container log show?\n\nFatal: INFERENCE_MODEL_PATH not set\nContainer exiting with code 1',
        options: [
          { text: 'The model file is corrupted', correct: false },
          { text: 'A required environment variable is missing or wrong', correct: true },
          { text: 'Docker is out of memory', correct: false },
          { text: 'The image is corrupted and needs to be rebuilt', correct: false },
        ]
      },
      {
        id: 't2',
        step: 's4',
        type: 'multiple-choice',
        question: 'You run `docker inspect ai-inference-prod` and see INFERENCE_MODEL_PATH=/models/yolov8n.pt but the file doesn\'t exist at that path. What\'s the fix?',
        options: [
          { text: 'docker rm ai-inference-prod and rebuild the image', correct: false },
          { text: 'Mount the correct model path as a volume when restarting the container', correct: true },
          { text: 'Copy the model file into the running container with docker cp', correct: false },
          { text: 'Set the env var to empty string to skip model loading', correct: false },
        ]
      },
      {
        id: 't3',
        step: 's5',
        type: 'command-fill',
        question: 'Which command starts the container with the correct volume mount for the model?',
        options: [
          { text: 'docker run -d -v /ai-edge/models:/models --name ai-inference-prod ai-inference:latest', correct: true },
          { text: 'docker start ai-inference-prod --mount /ai-edge/models', correct: false },
          { text: 'docker exec ai-inference-prod mkdir -p /models', correct: false },
          { text: 'docker update --volume /models ai-inference-prod', correct: false },
        ]
      }
    ],
    requiredCommands: ['docker ps', 'docker logs', 'docker inspect'],
    diagnosticCommands: {
      'docker ps':              { output: getDockerPsOutput(true), scores: 20, step: 's1' },
      'docker ps -a':           { output: getDockerPsAllOutput(), scores: 25, step: 's1' },
      'docker logs ai-inference-prod': { output: getDockerCrashLogs(), scores: 30, step: 's2' },
      'docker logs --tail 50 ai-inference-prod': { output: getDockerCrashLogs(), scores: 25, step: 's2' },
      'docker inspect ai-inference-prod': { output: getDockerInspect(), scores: 25, step: 's3' },
      'docker events': { output: 'container die  ai-inference-prod (exitCode=1)\ncontainer start ai-inference-prod\ncontainer die  ai-inference-prod (exitCode=1)\ncontainer start ai-inference-prod', scores: 20 },
      'docker stats': { output: 'CONTAINER     CPU%   MEM USAGE/LIMIT   MEM%\nnvr-proxy     2.1%   145MiB/32GiB     0.44%\nnginx-proxy   0.5%   22MiB/32GiB      0.07%', scores: 15 },
      'docker images': { output: 'REPOSITORY         TAG     IMAGE ID       CREATED\nai-inference       latest  a1b2c3d4e5f6   2 days ago   2.1GB\nnvr-proxy          v2      f6e5d4c3b2a1   1 week ago   850MB', scores: 15 },
    },
    fixCommands: {
      'docker stop ai-inference-prod':  { message: 'Container stopped', step: 's4' },
      'docker rm ai-inference-prod':    { message: 'Container removed', step: 's4' },
      'docker run -d -v /ai-edge/models:/models --name ai-inference-prod ai-inference:latest': {
        message: '✅ Container started with correct volume mount! Monitoring stability...',
        step: 's5', resolvesAfterFix: true
      },
    },
    logs: getDockerRestartLogs(),
    networkState: getDefaultNetworkState(),
    tools: ['docker ps','docker logs','docker inspect','docker stats','docker images'],
    xpReward: 380,
    tags: ['docker','container','environment','ai-edge']
  },

  // ════════════════════════════════
  // KUBERNETES — CrashLoopBackOff
  // ════════════════════════════════
  {
    id: 'k8s-crashloop',
    category: 'kubernetes',
    categoryIcon: '☸️',
    title: 'CRITICAL: inference-deployment CrashLoopBackOff',
    difficulty: ['mid','senior','oncall'],
    slaSeconds: 300,
    brief: `The inference-deployment in the ai-edge namespace has entered CrashLoopBackOff. 0/3 pods are ready. The pipeline is down and cameras are queuing frames with no processing. Diagnose and restore service.`,
    systemState: {
      cpu: 60, mem: 55, disk: 52, net: 40,
      services: [
        { name: 'kube-apiserver',   status: 'ok' },
        { name: 'inference-deploy', status: 'err' },
        { name: 'kubelet',          status: 'ok' },
        { name: 'coredns',          status: 'ok' },
      ]
    },
    hints: [
      'Start with: kubectl get pods -n ai-edge',
      'Describe the failing pod for events',
      'Check the ConfigMap — the model path might have changed',
      'Use kubectl logs <pod-name> -n ai-edge --previous to see crash logs'
    ],
    steps: [
      { id: 's1', text: 'List pods in ai-edge namespace' },
      { id: 's2', text: 'Describe the crashing pod' },
      { id: 's3', text: 'Check pod logs from last crash' },
      { id: 's4', text: 'Find and fix the config issue' },
      { id: 's5', text: 'Rollout restart and verify' },
    ],
    tasks: [
      {
        id: 't1',
        step: 's3',
        type: 'multiple-choice',
        question: 'kubectl describe pod shows:\nReason: CrashLoopBackOff\nMessage: Back-off restarting failed container\nRestart Count: 12\n\nThe Events section shows:\nError: configmaps "inference-config" not found\n\nWhat is the root cause?',
        options: [
          { text: 'The container image is corrupted', correct: false },
          { text: 'The node has insufficient resources', correct: false },
          { text: 'A required ConfigMap does not exist in the namespace', correct: true },
          { text: 'The pod has no network access', correct: false },
        ]
      },
      {
        id: 't2',
        step: 's4',
        type: 'multiple-choice',
        question: 'The ConfigMap "inference-config" was deleted during a cleanup operation. How do you restore it?',
        options: [
          { text: 'kubectl rollout undo deployment/inference-deployment -n ai-edge', correct: false },
          { text: 'Recreate the ConfigMap from the backup in Git or from the template', correct: true },
          { text: 'kubectl delete pod --all -n ai-edge and let them recreate', correct: false },
          { text: 'Scale the deployment to 0 and back to 3', correct: false },
        ]
      },
      {
        id: 't3',
        step: 's5',
        type: 'multiple-choice',
        question: 'After recreating the ConfigMap, how do you force a rolling restart?',
        options: [
          { text: 'kubectl apply -f deployment.yaml', correct: false },
          { text: 'kubectl rollout restart deployment/inference-deployment -n ai-edge', correct: true },
          { text: 'kubectl delete pod --all -n ai-edge', correct: false },
          { text: 'kubectl scale deployment inference-deployment --replicas=0 -n ai-edge', correct: false },
        ]
      }
    ],
    requiredCommands: ['kubectl get','kubectl describe','kubectl logs'],
    diagnosticCommands: {
      'kubectl get pods':               { output: getK8sPodsOutput(false), scores: 15 },
      'kubectl get pods -n ai-edge':    { output: getK8sPodsOutput(true), scores: 25, step: 's1' },
      'kubectl get pods -A':            { output: getK8sPodsAll(), scores: 20 },
      'kubectl get all -n ai-edge':     { output: getK8sAllOutput(), scores: 20 },
      'kubectl describe pod inference-deployment-7d5f8b-xk9qp -n ai-edge': { output: getK8sDescribe(), scores: 30, step: 's2' },
      'kubectl logs inference-deployment-7d5f8b-xk9qp -n ai-edge':          { output: getK8sCrashLogs(), scores: 25, step: 's3' },
      'kubectl logs inference-deployment-7d5f8b-xk9qp -n ai-edge --previous': { output: getK8sPrevLogs(), scores: 30, step: 's3' },
      'kubectl get configmap -n ai-edge': { output: 'NAME              DATA   AGE\nnginx-config      3      45d\nmodel-registry    2      45d\n\n⚠ inference-config is missing!', scores: 25, step: 's4' },
      'kubectl get events -n ai-edge':  { output: getK8sEvents(), scores: 20 },
      'kubectl get nodes':              { output: getK8sNodes(), scores: 15 },
    },
    fixCommands: {
      'kubectl create configmap inference-config --from-file=/ai-edge/config/ -n ai-edge': {
        message: 'ConfigMap "inference-config" created', step: 's4'
      },
      'kubectl rollout restart deployment/inference-deployment -n ai-edge': {
        message: 'Rolling restart initiated...', step: 's5', resolvesAfterFix: true
      },
    },
    logs: getK8sLogs(),
    networkState: getK8sNetworkState(),
    tools: ['kubectl get','kubectl describe','kubectl logs','kubectl rollout'],
    xpReward: 420,
    tags: ['kubernetes','k8s','crashloop','configmap','ai-edge']
  },

  // ════════════════════════════════
  // NETWORKING — DNS DOWN
  // ════════════════════════════════
  {
    id: 'networking-dns',
    category: 'networking',
    categoryIcon: '🌐',
    title: 'INCIDENT: All External Connections Failing',
    difficulty: ['junior','mid','senior','oncall'],
    slaSeconds: 240,
    brief: `All services that depend on DNS resolution are failing. Docker Hub pulls fail, cloud API calls timeout, and the monitoring system can't reach external endpoints. Internal IPs still work. Diagnose and fix.`,
    systemState: {
      cpu: 15, mem: 42, disk: 45, net: 80,
      services: [
        { name: 'nginx',    status: 'ok' },
        { name: 'docker',   status: 'ok' },
        { name: 'systemd-resolved', status: 'err' },
        { name: 'coredns',  status: 'err' },
      ]
    },
    hints: [
      'Try ping 8.8.8.8 vs ping google.com — do you see a difference?',
      'Check /etc/resolv.conf for nameserver config',
      'systemd-resolved might be stopped',
      'resolvectl status shows current DNS configuration'
    ],
    steps: [
      { id: 's1', text: 'Test DNS resolution vs IP connectivity' },
      { id: 's2', text: 'Check DNS resolver configuration' },
      { id: 's3', text: 'Identify DNS service status' },
      { id: 's4', text: 'Fix DNS resolution' },
      { id: 's5', text: 'Verify all services recover' },
    ],
    tasks: [
      {
        id: 't1',
        step: 's3',
        type: 'multiple-choice',
        question: 'ping 8.8.8.8 succeeds. ping google.com fails with "Name or service not known". This means:',
        options: [
          { text: 'The internet connection is down', correct: false },
          { text: 'DNS resolution is broken, but network connectivity is fine', correct: true },
          { text: 'The firewall is blocking HTTP traffic', correct: false },
          { text: 'Google.com is experiencing an outage', correct: false },
        ]
      },
      {
        id: 't2',
        step: 's4',
        type: 'multiple-choice',
        question: 'resolvectl status shows: "DNS Server: (none)". /etc/resolv.conf points to 127.0.0.53. What is the issue?',
        options: [
          { text: 'The /etc/resolv.conf file needs to be deleted', correct: false },
          { text: 'systemd-resolved is stopped and needs to be restarted', correct: true },
          { text: 'The firewall is blocking port 53', correct: false },
          { text: 'The kernel needs to be updated for DNS support', correct: false },
        ]
      },
      {
        id: 't3',
        step: 's5',
        type: 'multiple-choice',
        question: 'After restarting systemd-resolved, what should you do to prevent this in future?',
        options: [
          { text: 'systemctl enable systemd-resolved', correct: true },
          { text: 'Hardcode 8.8.8.8 in /etc/resolv.conf directly', correct: false },
          { text: 'Install bind9 as a backup DNS server', correct: false },
          { text: 'Create a cron job to restart resolved every hour', correct: false },
        ]
      }
    ],
    requiredCommands: ['ping','nslookup','dig','cat /etc/resolv.conf','systemctl'],
    diagnosticCommands: {
      'ping google.com':       { output: 'ping: google.com: Name or service not known', scores: 20, step: 's1' },
      'ping 8.8.8.8':          { output: 'PING 8.8.8.8 (8.8.8.8): 56 data bytes\n64 bytes from 8.8.8.8: icmp_seq=1 ttl=55 time=12.3 ms\n64 bytes from 8.8.8.8: icmp_seq=2 ttl=55 time=11.9 ms', scores: 25, step: 's1' },
      'nslookup google.com':   { output: ';; connection timed out; no servers could be reached', scores: 25, step: 's1' },
      'dig google.com':        { output: ';; connection timed out; no servers could be reached\n\n; <<>> DiG 9.16 <<>> google.com\n;; QUESTION SECTION:\n;google.com. IN A', scores: 25 },
      'cat /etc/resolv.conf':  { output: getFileContent('/etc/resolv.conf'), scores: 20, step: 's2' },
      'resolvectl status':     { output: 'Global\n       Protocols: -LLMNR -mDNS -DNSOverTLS DNSSEC=no/unsupported\nresolv.conf mode: stub\n\nLink 2 (eth0)\n    Current Scopes: DNS\n DNS Server: (none)  ⚠ NO DNS SERVERS CONFIGURED', scores: 30, step: 's2' },
      'systemctl status systemd-resolved': { output: getServiceStatus('systemd-resolved','inactive','Process: 1234 ExecStart=/lib/systemd/systemd-resolved (code=exited, status=1/FAILURE)'), scores: 25, step: 's3' },
      'systemctl status coredns': { output: getServiceStatus('coredns','inactive','not found on this host'), scores: 15 },
      'ss -tulpn | grep 53':   { output: '(no output — nothing listening on port 53)', scores: 20 },
      'ip route':              { output: getIpRouteOutput(), scores: 15 },
      'ip addr':               { output: getIpAddrOutput(), scores: 15 },
      'nmcli':                 { output: getNmcliOutput(), scores: 15 },
      'traceroute google.com': { output: 'traceroute: google.com: Name or service not known', scores: 15 },
    },
    fixCommands: {
      'systemctl start systemd-resolved':  { message: 'systemd-resolved started', step: 's4' },
      'systemctl enable systemd-resolved': { message: 'systemd-resolved enabled on boot', step: 's4' },
      'systemctl restart systemd-resolved': { message: 'systemd-resolved restarted!', step: 's4', resolvesAfterFix: true },
    },
    logs: getDnsLogs(),
    networkState: getDnsNetworkState(),
    tools: ['ping','nslookup','dig','ip','ss','traceroute','systemctl'],
    xpReward: 320,
    tags: ['networking','dns','systemd','resolved']
  },

  // ════════════════════════════════
  // HARDWARE — CAMERAS OFFLINE
  // ════════════════════════════════
  {
    id: 'hardware-cameras-offline',
    category: 'networking',
    categoryIcon: '📷',
    title: 'CRITICAL: 6/8 Cameras Offline — PoE Failure',
    difficulty: ['mid','senior','oncall'],
    slaSeconds: 360,
    brief: `6 of 8 cameras have gone offline simultaneously. All affected cameras are on the same network switch (switch-core-01). Cameras on switch-edge-02 are still working. The NVR is not recording from the affected cameras. Diagnose the failure.`,
    systemState: {
      cpu: 15, mem: 35, disk: 45, net: 30,
      services: [
        { name: 'nvr-01',   status: 'ok' },
        { name: 'nvr-02',   status: 'ok' },
        { name: 'rtsp-proxy', status: 'warn' },
        { name: 'camera-agent', status: 'err' },
      ]
    },
    hints: [
      'All offline cameras share switch-core-01 — this is the common factor',
      'Try pinging cameras vs their IPs directly',
      'Check if the switch management interface responds',
      'PoE budget can be exceeded if too many cameras are connected'
    ],
    steps: [
      { id: 's1', text: 'Identify which cameras are offline' },
      { id: 's2', text: 'Test network connectivity to affected cameras' },
      { id: 's3', text: 'Isolate to switch-level issue' },
      { id: 's4', text: 'Diagnose PoE failure cause' },
      { id: 's5', text: 'Restore cameras and verify feeds' },
    ],
    tasks: [
      {
        id: 't1',
        step: 's3',
        type: 'multiple-choice',
        question: 'ping 10.10.0.10 (cam-entrance-01, online) succeeds. ping 10.10.0.20 (cam-parking-01, offline) fails. Both cameras use the same VLAN. What should you check next?',
        options: [
          { text: 'Check DNS configuration', correct: false },
          { text: 'Check which switch each camera is connected to and that switch\'s status', correct: true },
          { text: 'Reboot the NVR server', correct: false },
          { text: 'Reset the cameras to factory defaults', correct: false },
        ]
      },
      {
        id: 't2',
        step: 's4',
        type: 'multiple-choice',
        question: 'curl http://192.168.1.1 (switch-core-01 management) returns "Connection refused". The switch is not pingable. What is most likely?',
        options: [
          { text: 'The switch lost power or has a hardware fault', correct: true },
          { text: 'The firewall blocked the switch', correct: false },
          { text: 'VLAN misconfiguration', correct: false },
          { text: 'DNS cannot resolve the switch hostname', correct: false },
        ]
      },
      {
        id: 't3',
        step: 's5',
        type: 'drag-drop',
        question: 'Order the recovery steps for the PoE switch failure:',
        items: [
          'Verify power to the switch (check power supply, PDU outlet)',
          'Physically inspect switch LEDs and power indicator',
          'If unpowered: restore power or replace power supply',
          'After switch powers up: verify PoE budget is not exceeded',
          'Verify cameras come back online one by one',
          'Update incident log and check for root cause (power surge?)',
        ],
        correctOrder: [1, 0, 2, 3, 4, 5]
      }
    ],
    requiredCommands: ['ping','curl','ip','ssh'],
    diagnosticCommands: {
      'ping 10.10.0.10':  { output: 'PING 10.10.0.10: 56 bytes from 10.10.0.10: icmp_seq=1 ttl=64 time=0.8 ms\n(online — cam-entrance-01)', scores: 15 },
      'ping 10.10.0.11':  { output: 'PING 10.10.0.11: 56 bytes from 10.10.0.11: icmp_seq=1 ttl=64 time=0.7 ms\n(online — cam-entrance-02)', scores: 15 },
      'ping 10.10.0.20':  { output: 'PING 10.10.0.20: Request timeout for icmp_seq 0\nPING 10.10.0.20: Request timeout for icmp_seq 1\n⚠ Host unreachable — cam-parking-01 OFFLINE', scores: 25, step: 's1' },
      'ping 10.10.0.21':  { output: 'Request timeout — cam-parking-02 OFFLINE', scores: 20, step: 's1' },
      'ping 192.168.1.1': { output: 'Request timeout — switch-core-01 NOT RESPONDING ⚠', scores: 30, step: 's3' },
      'curl http://192.168.1.1': { output: 'curl: (7) Failed to connect to 192.168.1.1 port 80: Connection refused\n⚠ Switch management interface unreachable', scores: 25, step: 's3' },
      'ssh admin@192.168.1.1': { output: 'ssh: connect to host 192.168.1.1 port 22: No route to host\n⚠ Switch SSH not responding', scores: 25, step: 's3' },
      'ip neigh':         { output: getArpOutput(), scores: 20, step: 's2' },
      'ip neigh show':    { output: getArpOutput(), scores: 20, step: 's2' },
      'arp -a':           { output: getArpOutput(), scores: 20, step: 's2' },
      'ip route':         { output: getIpRouteOutput(), scores: 15 },
      'cat /var/log/camera.log': { output: getFileContent('/var/log/camera.log'), scores: 20 },
      'cat /var/log/syslog': { output: getFileContent('/var/log/syslog'), scores: 10 },
    },
    fixCommands: {
      'ping -c 10 192.168.1.1': { output: '10 packets transmitted, 0 received, 100% packet loss\n⚠ Confirmed: switch-core-01 completely unreachable', step: 's4', scores: 20 },
    },
    logs: getCameraLogs(),
    networkState: getCameraNetworkState(),
    tools: ['ping','curl','ip','ssh','arp','cat'],
    xpReward: 350,
    tags: ['hardware','cameras','poe','switch','networking']
  },

  // ════════════════════════════════
  // CI/CD — PIPELINE FAILURE
  // ════════════════════════════════
  {
    id: 'cicd-secrets-missing',
    category: 'cicd',
    categoryIcon: '⚙️',
    title: 'CRITICAL: Production Deploy Failed — Secrets Missing',
    difficulty: ['junior','mid','senior','oncall'],
    slaSeconds: 240,
    brief: `The GitHub Actions deployment pipeline for ai-inference:v2.1.4 failed. The production deployment is stuck on the old version. A critical security patch is in v2.1.4 and must deploy within SLA. Find and fix the pipeline failure.`,
    systemState: {
      cpu: 20, mem: 40, disk: 50, net: 60,
      services: [
        { name: 'github-actions', status: 'err' },
        { name: 'docker-registry', status: 'ok' },
        { name: 'k8s-deploy',     status: 'warn' },
        { name: 'nginx',          status: 'ok' },
      ]
    },
    hints: [
      'Read the full pipeline error — it usually tells you exactly what failed',
      'DOCKER_REGISTRY_TOKEN might have expired',
      'GitHub Actions secrets need to be re-added in repo Settings > Secrets',
      'Check the pipeline YAML for which secrets are referenced'
    ],
    steps: [
      { id: 's1', text: 'Read and understand the pipeline error' },
      { id: 's2', text: 'Identify which secret is missing or expired' },
      { id: 's3', text: 'Locate where to add/update the secret' },
      { id: 's4', text: 'Re-trigger the pipeline' },
      { id: 's5', text: 'Verify deployment succeeded' },
    ],
    tasks: [
      {
        id: 't1',
        step: 's3',
        type: 'multiple-choice',
        question: 'The GitHub Actions log shows:\nError: unauthorized: authentication required\nError: docker login failed\nSecret DOCKER_REGISTRY_TOKEN is set but authentication fails.\n\nWhat is the most likely cause?',
        options: [
          { text: 'The Dockerfile has a syntax error', correct: false },
          { text: 'The DOCKER_REGISTRY_TOKEN secret has expired or been revoked', correct: true },
          { text: 'Docker Hub is down', correct: false },
          { text: 'The GitHub Actions runner has no internet access', correct: false },
        ]
      },
      {
        id: 't2',
        step: 's4',
        type: 'multiple-choice',
        question: 'Where do you update the DOCKER_REGISTRY_TOKEN secret for GitHub Actions?',
        options: [
          { text: 'In the .github/workflows/deploy.yml file directly', correct: false },
          { text: 'Repository Settings > Secrets and variables > Actions', correct: true },
          { text: 'In the Dockerfile as an ENV variable', correct: false },
          { text: 'In the .env file at the repo root', correct: false },
        ]
      },
      {
        id: 't3',
        step: 's5',
        type: 'multiple-choice',
        question: 'After updating the token, how do you re-trigger the pipeline without a new commit?',
        options: [
          { text: 'Push an empty commit: git commit --allow-empty -m "trigger"', correct: false },
          { text: 'Use the "Re-run all jobs" button in GitHub Actions UI, or gh workflow run', correct: true },
          { text: 'Delete and recreate the branch', correct: false },
          { text: 'Create a new tag to trigger the tag-based workflow', correct: false },
        ]
      }
    ],
    requiredCommands: ['git','curl','cat'],
    diagnosticCommands: {
      'git status':           { output: 'On branch main\nYour branch is up to date with origin/main.\nnothing to commit, working tree clean', scores: 10 },
      'git log --oneline -5': { output: 'a3f9c21 fix: critical security patch CVE-2024-4812 (v2.1.4)\nb2e8d10 feat: add RTSP reconnect logic\nc1d7a09 refactor: model loading pipeline\n4f6b0e8 fix: OOM prevention in workers\n3a5c7d8 chore: update dependencies', scores: 15, step: 's1' },
      'cat .github/workflows/deploy.yml': { output: getPipelineYaml(), scores: 25, step: 's2' },
      'curl -H "Authorization: Bearer $DOCKER_REGISTRY_TOKEN" https://registry.hub.docker.com/v2/': {
        output: '{"message":"unauthorized: authentication required"}', scores: 25, step: 's2'
      },
      'cat /var/log/k8s.log':  { output: 'Deployment inference-deployment: 3/3 replicas on v2.1.3 (old)\nAwaiting updated image push...', scores: 15 },
    },
    fixCommands: {},
    logs: getCICDLogs(),
    networkState: getDefaultNetworkState(),
    tools: ['git','cat','curl'],
    xpReward: 300,
    tags: ['cicd','github-actions','secrets','docker','deploy']
  },

  // ════════════════════════════════
  // CLOUD — EC2 UNREACHABLE
  // ════════════════════════════════
  {
    id: 'cloud-ec2-unreachable',
    category: 'cloud',
    categoryIcon: '☁️',
    title: 'INCIDENT: EC2 Instance Unreachable Post-Deploy',
    difficulty: ['mid','senior','oncall'],
    slaSeconds: 280,
    brief: `After a routine deployment, the EC2 instance hosting the cloud inference API (i-0abc1234def) became unreachable. SSH fails, HTTP fails, and the health check is timing out. The edge servers cannot upload inference results. Diagnose remotely.`,
    systemState: {
      cpu: 20, mem: 45, disk: 48, net: 10,
      services: [
        { name: 'edge-uploader',  status: 'err' },
        { name: 'cloud-api',      status: 'err' },
        { name: 'local-ai',       status: 'ok' },
        { name: 'nvr-recording',  status: 'ok' },
      ]
    },
    hints: [
      'Check if the instance is running in the AWS console',
      'Security Group rules may have changed during the deployment',
      'The default Security Group might not allow SSH (port 22) or HTTP (80/443)',
      'Check VPC routing — the NAT gateway or Internet Gateway might be missing'
    ],
    steps: [
      { id: 's1', text: 'Test basic connectivity to the instance' },
      { id: 's2', text: 'Check Security Group rules' },
      { id: 's3', text: 'Verify the instance is running' },
      { id: 's4', text: 'Identify and fix the security group issue' },
      { id: 's5', text: 'Verify connectivity restored' },
    ],
    tasks: [
      {
        id: 't1',
        step: 's3',
        type: 'multiple-choice',
        question: 'ssh ec2-user@54.123.45.67 fails with "Connection timed out". curl http://54.123.45.67/health also times out. ping times out. The instance is RUNNING in AWS console. What is most likely?',
        options: [
          { text: 'The instance\'s OS has crashed (kernel panic)', correct: false },
          { text: 'Security Group is blocking all inbound traffic', correct: true },
          { text: 'The instance ran out of disk space', correct: false },
          { text: 'The elastic IP was released', correct: false },
        ]
      },
      {
        id: 't2',
        step: 's4',
        type: 'multiple-choice',
        question: 'You inspect the Security Group sg-0abc1234 and see:\nInbound rules: (empty)\nThe deployment script ran aws ec2 revoke-security-group-ingress incorrectly. What do you do?',
        options: [
          { text: 'Terminate and recreate the instance', correct: false },
          { text: 'Add back the correct inbound rules: SSH (22) from office IP, HTTPS (443) from 0.0.0.0/0', correct: true },
          { text: 'Change the instance type', correct: false },
          { text: 'Create a new Elastic IP address', correct: false },
        ]
      },
      {
        id: 't3',
        step: 's5',
        type: 'multiple-choice',
        question: 'Which AWS CLI command re-adds SSH access from your office (203.0.113.5/32)?',
        options: [
          { text: 'aws ec2 authorize-security-group-ingress --group-id sg-0abc1234 --protocol tcp --port 22 --cidr 203.0.113.5/32', correct: true },
          { text: 'aws ec2 add-rule --sg sg-0abc1234 --port 22 --source 203.0.113.5', correct: false },
          { text: 'aws ec2 update-security-group --id sg-0abc1234 --allow ssh', correct: false },
          { text: 'aws ec2 create-security-group-rule --port 22 --group sg-0abc1234', correct: false },
        ]
      }
    ],
    requiredCommands: ['ping','ssh','curl','traceroute'],
    diagnosticCommands: {
      'ping 54.123.45.67':      { output: 'Request timeout for icmp_seq 0\nRequest timeout for icmp_seq 1\n⚠ Host unreachable from internet', scores: 20, step: 's1' },
      'ssh ec2-user@54.123.45.67': { output: 'ssh: connect to host 54.123.45.67 port 22: Connection timed out\n⚠ SSH connection timed out (firewall/SG blocking?)', scores: 25, step: 's1' },
      'curl http://54.123.45.67/health': { output: 'curl: (28) Connection timed out after 30001 milliseconds', scores: 20, step: 's1' },
      'traceroute 54.123.45.67': { output: 'traceroute to 54.123.45.67\n1  192.168.1.1 (gateway) 1.2ms\n2  * * *\n3  * * *\n(packets dropped — Security Group blocking)', scores: 25, step: 's2' },
      'curl https://ec2.amazonaws.com': { output: getEC2StatusOutput(), scores: 15 },
    },
    fixCommands: {
      'aws ec2 authorize-security-group-ingress --group-id sg-0abc1234 --protocol tcp --port 22 --cidr 203.0.113.5/32': {
        message: 'Inbound rule added: SSH from 203.0.113.5/32', step: 's4'
      },
      'aws ec2 authorize-security-group-ingress --group-id sg-0abc1234 --protocol tcp --port 443 --cidr 0.0.0.0/0': {
        message: 'Inbound rule added: HTTPS from anywhere', step: 's4', resolvesAfterFix: true
      },
    },
    logs: getCloudLogs(),
    networkState: getCloudNetworkState(),
    tools: ['ping','ssh','curl','traceroute'],
    xpReward: 370,
    tags: ['cloud','aws','ec2','security-group','networking']
  },

  // ════════════════════════════════
  // INCIDENT RESPONSE — Production Outage
  // ════════════════════════════════
  {
    id: 'incident-production-outage',
    category: 'linux-basics',
    categoryIcon: '🚨',
    title: '⚠️ P0: TOTAL PRODUCTION OUTAGE — ALL SYSTEMS DOWN',
    difficulty: ['senior','oncall'],
    slaSeconds: 420,
    brief: `🚨 ALL HANDS ON DECK 🚨\n\nAt 09:01 UTC, all AI edge servers lost connectivity. 100% of cameras offline. NVR not recording. Cloud API unreachable. Multiple alerts firing simultaneously.\n\nYou are the primary on-call. Diagnose the root cause of this cascading failure and restore service.`,
    systemState: {
      cpu: 5, mem: 30, disk: 98, net: 0,
      services: [
        { name: 'ai-inference', status: 'err' },
        { name: 'nginx',        status: 'err' },
        { name: 'docker',       status: 'err' },
        { name: 'networking',   status: 'err' },
      ]
    },
    hints: [
      'In a P0, check the most fundamental things first: power, network, disk',
      'The disk was at 98% — this is likely cascading into everything else',
      'Check if Docker failed first — it would explain AI + nginx failure',
      'Work top-down: Infrastructure → Platform → Application',
    ],
    steps: [
      { id: 's1', text: 'Run initial triage — what IS working?' },
      { id: 's2', text: 'Identify root cause (disk/network/power?)' },
      { id: 's3', text: 'Fix the foundational issue first' },
      { id: 's4', text: 'Restore Docker and core services' },
      { id: 's5', text: 'Bring AI pipeline back online' },
      { id: 's6', text: 'Verify all cameras and confirm incident closure' },
    ],
    tasks: [
      {
        id: 't1',
        step: 's3',
        type: 'multiple-choice',
        question: 'Multiple systems are failing simultaneously. What is the CORRECT incident response approach?',
        options: [
          { text: 'Restart everything simultaneously', correct: false },
          { text: 'Triage from infrastructure up: check disk/network/power first, then platform, then app', correct: true },
          { text: 'Start with the most complex component first', correct: false },
          { text: 'Wait for more data before acting', correct: false },
        ]
      },
      {
        id: 't2',
        step: 's4',
        type: 'multiple-choice',
        question: 'df -h shows /data at 100%. journalctl shows Docker failed to start with "no space left on device". This means:',
        options: [
          { text: 'The disk hardware has failed', correct: false },
          { text: 'A full disk caused Docker to fail, which cascaded to AI and nginx', correct: true },
          { text: 'The network failure caused the disk to fill up', correct: false },
          { text: 'Docker and disk issues are unrelated', correct: false },
        ]
      },
      {
        id: 't3',
        step: 's5',
        type: 'multiple-choice',
        question: 'After clearing disk space, what is the CORRECT restart sequence?',
        options: [
          { text: 'AI inference → Docker → nginx (app to infra)', correct: false },
          { text: 'All services simultaneously', correct: false },
          { text: 'Docker → nginx → AI inference (infra to app)', correct: true },
          { text: 'nginx → AI inference → Docker', correct: false },
        ]
      }
    ],
    requiredCommands: ['df','journalctl','systemctl','docker','find'],
    diagnosticCommands: {
      'df -h':             { output: getDfOutputCritical(), scores: 25, step: 's1' },
      'systemctl status docker': { output: getServiceStatus('docker','failed','No space left on device — overlay2 storage driver failed'), scores: 25, step: 's2' },
      'journalctl -u docker --since "1 hour ago"': { output: getDockerFailLogs(), scores: 25, step: 's2' },
      'systemctl status nginx':  { output: getServiceStatus('nginx','failed','upstream: docker network unavailable'), scores: 20 },
      'systemctl status ai-inference': { output: getServiceStatus('ai-inference','failed','dependency docker failed'), scores: 20 },
      'ping 8.8.8.8':      { output: 'PING 8.8.8.8: 56 bytes: icmp_seq=1 ttl=55 time=12ms\n✓ Network is UP — this is not a network issue', scores: 20, step: 's1' },
      'ip addr':           { output: getIpAddrOutput(), scores: 15 },
      'du -sh /data/*':    { output: '280G /data/recordings\n120G /data/ai-cache\n15G  /data/models\n85G  /data/backups', scores: 20, step: 's2' },
    },
    fixCommands: {
      'find /data/recordings -mtime +7 -delete': { message: '280GB freed!', freesDisk: 55, step: 's3' },
      'rm -rf /data/ai-cache/*':                 { message: 'AI cache cleared (120GB)', freesDisk: 22 },
      'systemctl start docker':       { message: 'Docker starting...', step: 's4' },
      'systemctl start nginx':        { message: 'nginx started', step: 's4' },
      'systemctl restart ai-inference': { message: '✅ AI inference back online!', step: 's5', resolvesAfterFix: true },
    },
    logs: getOutageLogs(),
    networkState: getOutageNetworkState(),
    tools: ['df','du','find','rm','systemctl','docker','journalctl'],
    xpReward: 600,
    tags: ['p0','outage','incident-response','disk','cascade']
  },

  // ════════════════════════════════
  // GIT — MERGE CONFLICT
  // ════════════════════════════════
  {
    id: 'git-merge-conflict',
    category: 'git',
    categoryIcon: '🔀',
    title: 'BLOCKED: Merge Conflict in Production Config',
    difficulty: ['junior','mid','senior','oncall'],
    slaSeconds: 240,
    brief: `A production deploy is blocked because a merge conflict in config/production.yaml prevents the branch from merging. Two developers modified the database pool settings simultaneously. Resolve the conflict and complete the merge.`,
    systemState: {
      cpu: 10, mem: 35, disk: 40, net: 50,
      services: [
        { name: 'git-remote', status: 'ok' },
        { name: 'ci-pipeline', status: 'warn' },
        { name: 'deploy-bot', status: 'err' },
        { name: 'app-server', status: 'ok' },
      ]
    },
    hints: [
      'Use git status to see which files have conflicts',
      'Look at the conflict markers <<<<<<< HEAD and >>>>>>> in the file',
      'After resolving, use git add then git commit to complete the merge',
      'The production config should use pool_size: 50 for the scale-up',
    ],
    steps: [
      { id: 's1', text: 'Identify the conflicted files' },
      { id: 's2', text: 'Examine the conflict markers' },
      { id: 's3', text: 'Resolve the conflict with correct values' },
      { id: 's4', text: 'Complete the merge and verify' },
    ],
    tasks: [
      {
        id: 't1',
        step: 's2',
        type: 'multiple-choice',
        question: 'You see conflict markers in config/production.yaml. HEAD has pool_size: 25, the feature branch has pool_size: 50. The feature branch is scaling the DB pool for higher traffic. What value should you keep?',
        options: [
          { text: 'Keep pool_size: 25 (HEAD version) since it is the current main branch', correct: false },
          { text: 'Keep pool_size: 50 (feature branch) since the scale-up is the intended change', correct: true },
          { text: 'Delete both and set pool_size: 10 to be safe', correct: false },
          { text: 'Remove the entire database section to avoid conflicts', correct: false },
        ],
      },
    ],
    diagnosticCommands: {
      'git status': { output: getGitMergeConflictStatus(), scores: 25, step: 's1' },
      'git diff': { output: getGitMergeConflictDiff(), scores: 30, step: 's2' },
      'git log --oneline -5': { output: 'a3f9c21 (HEAD -> main) chore: update dependencies\nb2e8d10 feat: add health checks\n| c1d7a09 (feature/scale-db) feat: increase db pool for scaling\n| d3c2b1a feat: add connection timeout config\n|/ e4f5a6b chore: initial db config', scores: 20, step: 's1' },
      'cat config/production.yaml': { output: getGitMergeConflictDiff(), scores: 20, step: 's2' },
      'git log --merge': { output: 'commit c1d7a09\nAuthor: dev-b\nDate: Jul 13\n\n    feat: increase db pool for scaling\n\ncommit a3f9c21\nAuthor: dev-a\nDate: Jul 13\n\n    chore: update dependencies', scores: 20 },
    },
    fixCommands: {
      'git add config/production.yaml': { message: 'Conflict marked as resolved', step: 's3' },
      'git commit -m "resolve merge conflict: use scaled pool_size"': { message: 'Merge commit created successfully!', step: 's4', resolvesAfterFix: true },
      'git merge --abort': { message: 'Merge aborted — back to pre-merge state', step: 's3' },
    },
    solution: { command: 'git commit -m "resolve merge conflict: use scaled pool_size"', message: 'Merge completed!', step: 's4' },
    logs: [
      { level: 'err', text: 'Jul 14 10:15:00 ci-server deploy-bot: ERROR merge conflict detected in config/production.yaml — deploy blocked' },
      { level: 'warn', text: 'Jul 14 10:14:55 ci-server deploy-bot: WARN auto-merge failed for PR #247' },
      { level: 'info', text: 'Jul 14 10:14:50 ci-server deploy-bot: INFO attempting merge of feature/scale-db into main' },
    ],
    networkState: getDefaultNetworkState(),
    tools: ['git','cat','vim'],
  },

  // ════════════════════════════════
  // GIT — DETACHED HEAD
  // ════════════════════════════════
  {
    id: 'git-detached-head',
    category: 'git',
    categoryIcon: '🔀',
    title: 'INCIDENT: Developer Commits Lost on Detached HEAD',
    difficulty: ['junior','mid','senior'],
    slaSeconds: 240,
    brief: `A developer ran git checkout on a commit hash and made 3 important commits on a detached HEAD. They then switched back to main and their commits appear lost. Recover the commits before garbage collection removes them.`,
    systemState: {
      cpu: 10, mem: 30, disk: 40, net: 50,
      services: [
        { name: 'git-remote', status: 'ok' },
        { name: 'app-server', status: 'ok' },
        { name: 'ci-pipeline', status: 'ok' },
        { name: 'deploy-bot', status: 'warn' },
      ]
    },
    hints: [
      'git reflog shows all recent HEAD movements including detached commits',
      'Once you find the commit hash, create a branch from it',
      'git branch recovery-branch <commit-hash> saves the commits',
      'git gc has not run yet so the commits are still recoverable',
    ],
    steps: [
      { id: 's1', text: 'Understand the situation — check current branch' },
      { id: 's2', text: 'Use reflog to find the lost commits' },
      { id: 's3', text: 'Create a branch to preserve the commits' },
      { id: 's4', text: 'Merge recovered commits into main' },
    ],
    tasks: [
      {
        id: 't1',
        step: 's2',
        type: 'multiple-choice',
        question: 'The developer made commits on a detached HEAD and then ran "git checkout main". How do you find the lost commits?',
        options: [
          { text: 'git log — it shows all commits in the repository', correct: false },
          { text: 'git reflog — it records all HEAD movements including detached HEAD commits', correct: true },
          { text: 'git stash list — detached commits are auto-stashed', correct: false },
          { text: 'git branch -a — the commits are on a hidden branch', correct: false },
        ],
      },
      {
        id: 't2',
        step: 's3',
        type: 'multiple-choice',
        question: 'You found the commit hash e4f5a6b in the reflog. What is the safest way to recover it?',
        options: [
          { text: 'git reset --hard e4f5a6b', correct: false },
          { text: 'git branch recovery e4f5a6b', correct: true },
          { text: 'git cherry-pick e4f5a6b (only recovers one commit)', correct: false },
          { text: 'git revert e4f5a6b', correct: false },
        ],
      },
    ],
    diagnosticCommands: {
      'git status': { output: 'On branch main\nYour branch is up to date with \'origin/main\'.\nnothing to commit, working tree clean', scores: 15, step: 's1' },
      'git log --oneline -5': { output: 'b1a0f9e (HEAD -> main, origin/main) chore: update dependencies\na0f9e8d feat: add monitoring endpoint\n9f8e7d6 fix: connection pooling\n8e7d6c5 feat: initial setup\n7d6c5b4 init: project scaffolding', scores: 15, step: 's1' },
      'git reflog': { output: 'b1a0f9e (HEAD -> main) HEAD@{0}: checkout: moving from e4f5a6b to main\ne4f5a6b HEAD@{1}: commit: fix: critical hotfix for auth bypass\nd3c2b1a HEAD@{2}: commit: add rate limiting to API\nc2b1a0f HEAD@{3}: commit: refactor: session handling\nb1a0f9e HEAD@{4}: checkout: moving from main to b1a0f9e^', scores: 30, step: 's2' },
      'git log --all --oneline': { output: getGitDetachedLog(), scores: 20 },
      'git fsck --lost-found': { output: 'dangling commit e4f5a6b\ndangling commit d3c2b1a\ndangling commit c2b1a0f', scores: 25, step: 's2' },
    },
    fixCommands: {
      'git branch recovery e4f5a6b': { message: 'Branch "recovery" created at e4f5a6b', step: 's3' },
      'git merge recovery': { message: 'Merge made by recursive strategy. 3 commits recovered and merged into main!', step: 's4', resolvesAfterFix: true },
      'git cherry-pick e4f5a6b': { message: 'Cherry-picked 1 commit (but 2 more are still orphaned!)', step: 's3' },
    },
    solution: { command: 'git merge recovery', message: 'All commits recovered!', step: 's4' },
    logs: [
      { level: 'warn', text: 'Jul 14 09:30:00 dev-workstation git: WARNING You are in detached HEAD state' },
      { level: 'info', text: 'Jul 14 09:25:00 dev-workstation git: INFO checkout: moving from main to b1a0f9e' },
      { level: 'info', text: 'Jul 14 09:35:00 dev-workstation git: INFO 3 commits made on detached HEAD' },
    ],
    networkState: getDefaultNetworkState(),
    tools: ['git'],
  },

  // ════════════════════════════════
  // DATABASES — CONNECTION POOL EXHAUSTED
  // ════════════════════════════════
  {
    id: 'db-connection-pool',
    category: 'databases',
    categoryIcon: '🗄️',
    title: 'CRITICAL: App Returning 500s — DB Pool Exhausted',
    difficulty: ['mid','senior','oncall'],
    slaSeconds: 300,
    brief: `The application is returning HTTP 500 errors to all users. The database connection pool is exhausted — 150 of 151 max connections are in use, most in Sleep state. Queries are timing out. Identify the cause and restore service.`,
    systemState: {
      cpu: 35, mem: 72, disk: 55, net: 60,
      services: [
        { name: 'mysql', status: 'warn' },
        { name: 'app-server', status: 'err' },
        { name: 'nginx', status: 'ok' },
        { name: 'redis', status: 'ok' },
      ]
    },
    hints: [
      'SHOW PROCESSLIST in MySQL reveals sleeping connections',
      'Most connections are in Sleep state for over an hour — they are leaked',
      'The application is not closing database connections properly',
      'Kill sleeping connections and fix the app connection pool settings',
    ],
    steps: [
      { id: 's1', text: 'Verify the database connection issue' },
      { id: 's2', text: 'Identify leaked/sleeping connections' },
      { id: 's3', text: 'Kill stale connections to restore service' },
      { id: 's4', text: 'Fix connection pool configuration' },
    ],
    tasks: [
      {
        id: 't1',
        step: 's2',
        type: 'multiple-choice',
        question: 'SHOW PROCESSLIST shows 147 connections in "Sleep" state for over 3600 seconds. What does this indicate?',
        options: [
          { text: 'The database is processing queries slowly', correct: false },
          { text: 'The application is leaking connections — not returning them to the pool', correct: true },
          { text: 'Too many users are connected simultaneously', correct: false },
          { text: 'MySQL needs more memory allocated', correct: false },
        ],
      },
      {
        id: 't2',
        step: 's3',
        type: 'multiple-choice',
        question: 'What is the immediate fix to restore service while the app code is being patched?',
        options: [
          { text: 'Restart MySQL entirely', correct: false },
          { text: 'Set wait_timeout to kill idle connections and kill current sleeping sessions', correct: true },
          { text: 'Increase max_connections to 10000', correct: false },
          { text: 'Disable connection pooling', correct: false },
        ],
      },
    ],
    diagnosticCommands: {
      'mysql -e "SHOW PROCESSLIST"': { output: getMysqlProcesslist(), scores: 30, step: 's1' },
      'mysql -e "SHOW STATUS LIKE \'Threads_connected\'"': { output: 'Variable_name      | Value\nThreads_connected  | 150\n\nWARNING: Near max_connections (151)!', scores: 25, step: 's1' },
      'mysql -e "SHOW VARIABLES LIKE \'max_connections\'"': { output: 'Variable_name    | Value\nmax_connections  | 151', scores: 20, step: 's2' },
      'mysql -e "SHOW VARIABLES LIKE \'wait_timeout\'"': { output: 'Variable_name  | Value\nwait_timeout   | 28800\n\nNOTE: wait_timeout is 8 hours — sleeping connections persist too long!', scores: 25, step: 's2' },
      'curl -s http://localhost:8080/health': { output: '{"status":"error","message":"SQLSTATE[HY000] [1040] Too many connections","timestamp":"2026-07-14T09:15:00Z"}', scores: 20, step: 's1' },
      'tail -20 /var/log/mysql/error.log': { output: '2026-07-14T09:10:00Z [Warning] Too many connections (max=151)\n2026-07-14T09:10:01Z [Error] Aborted connection 148 to db: \'appdb\' (Got timeout reading communication packets)', scores: 20 },
    },
    fixCommands: {
      'mysql -e "SET GLOBAL wait_timeout = 300"': { message: 'wait_timeout set to 300 seconds — idle connections will now be killed', step: 's3' },
      'mysql -e "SELECT CONCAT(\'KILL \', id, \';\') FROM information_schema.processlist WHERE command = \'Sleep\' AND time > 300" | mysql': { message: 'Killed 147 sleeping connections! Threads_connected dropped to 3.', step: 's3' },
      'systemctl restart app-server': { message: 'Application restarted with fresh connection pool', step: 's4', resolvesAfterFix: true },
    },
    solution: { command: 'systemctl restart app-server', message: 'Service restored!', step: 's4' },
    logs: [
      { level: 'err', text: '2026-07-14T09:10:00Z app-server: ERROR SQLSTATE[HY000] [1040] Too many connections' },
      { level: 'err', text: '2026-07-14T09:10:01Z mysql: ERROR Too many connections (max_connections=151)' },
      { level: 'warn', text: '2026-07-14T09:05:00Z app-server: WARN Connection pool at 95% capacity (143/151)' },
      { level: 'info', text: '2026-07-14T08:00:00Z app-server: INFO Application started, connection pool initialized' },
    ],
    networkState: getDefaultNetworkState(),
    tools: ['mysql','curl','systemctl','tail'],
  },

  // ════════════════════════════════
  // DATABASES — REPLICATION LAG
  // ════════════════════════════════
  {
    id: 'db-replication-lag',
    category: 'databases',
    categoryIcon: '🗄️',
    title: 'WARNING: MySQL Replica Lagging 1+ Hour Behind',
    difficulty: ['mid','senior','oncall'],
    slaSeconds: 300,
    brief: `The MySQL read replica is lagging over 1 hour behind the primary. Read queries are returning stale data. The replica is 3 binlog files behind. Users are seeing outdated information on dashboard pages that use the read replica.`,
    systemState: {
      cpu: 85, mem: 70, disk: 65, net: 50,
      services: [
        { name: 'mysql-primary', status: 'ok' },
        { name: 'mysql-replica', status: 'warn' },
        { name: 'app-server', status: 'ok' },
        { name: 'nginx', status: 'ok' },
      ]
    },
    hints: [
      'SHOW SLAVE STATUS\\G shows replication state and lag',
      'Check Seconds_Behind_Master and relay log positions',
      'High CPU on replica could mean a slow query is blocking replication',
      'Check if a long-running ALTER TABLE or large transaction is blocking the SQL thread',
    ],
    steps: [
      { id: 's1', text: 'Check replication status and lag' },
      { id: 's2', text: 'Identify what is causing the lag' },
      { id: 's3', text: 'Fix the replication bottleneck' },
      { id: 's4', text: 'Verify replica has caught up' },
    ],
    tasks: [
      {
        id: 't1',
        step: 's1',
        type: 'multiple-choice',
        question: 'SHOW SLAVE STATUS shows Seconds_Behind_Master: 3847 and the relay log is 3 binlogs behind. Slave_SQL_Running: Yes. What does this mean?',
        options: [
          { text: 'Replication is broken and needs to be re-initialized', correct: false },
          { text: 'The SQL thread is running but applying events too slowly to keep up', correct: true },
          { text: 'The IO thread is not fetching binlogs from the primary', correct: false },
          { text: 'The primary database is down', correct: false },
        ],
      },
      {
        id: 't2',
        step: 's3',
        type: 'multiple-choice',
        question: 'You find a long-running ALTER TABLE on the replica blocking replication. What should you do?',
        options: [
          { text: 'Kill the ALTER TABLE query on the replica and let replication catch up', correct: true },
          { text: 'Restart MySQL on the replica', correct: false },
          { text: 'Run the ALTER TABLE on the primary too', correct: false },
          { text: 'Increase max_connections on the replica', correct: false },
        ],
      },
    ],
    diagnosticCommands: {
      'mysql -e "SHOW SLAVE STATUS\\G"': { output: getMysqlSlaveStatus(), scores: 30, step: 's1' },
      'mysql -e "SHOW PROCESSLIST"': { output: '+----+------+-------+------+---------+------+--------------------+--------------------------------------+\n| Id | User | Host  | db   | Command | Time | State              | Info                                 |\n+----+------+-------+------+---------+------+--------------------+--------------------------------------+\n|  1 | repl | primary:3306 | NULL | Connect | 3847 | applying binlog  | NULL                               |\n|  5 | root | local | appdb| Query   | 2400 | altering table     | ALTER TABLE orders ADD INDEX idx_date(order_date) |\n+----+------+-------+------+---------+------+--------------------+--------------------------------------+\n\nWARNING: Query #5 is a long-running ALTER TABLE blocking replication!', scores: 25, step: 's2' },
      'mysql -e "SHOW GLOBAL STATUS LIKE \'Seconds_Behind_Master\'"': { output: 'Variable_name          | Value\nSeconds_Behind_Master  | 3847\n\nWARNING: Replica is over 1 hour behind!', scores: 20, step: 's1' },
      'iostat -x 1 3': { output: 'Device  r/s    w/s   rkB/s   wkB/s  %util\nsda     245.0  180.0  12800   9200   98.5%\n\nWARNING: Disk I/O at 98.5% utilization — ALTER TABLE is thrashing disk!', scores: 20, step: 's2' },
    },
    fixCommands: {
      'mysql -e "KILL 5"': { message: 'Killed long-running ALTER TABLE query. Replication SQL thread unblocked.', step: 's3' },
      'mysql -e "SHOW SLAVE STATUS\\G" | grep Seconds_Behind': { message: 'Seconds_Behind_Master: 120 (catching up rapidly!)', step: 's4', resolvesAfterFix: true },
    },
    solution: { command: 'mysql -e "KILL 5"', message: 'Replication catching up!', step: 's3' },
    logs: [
      { level: 'warn', text: '2026-07-14T08:10:00Z mysql-replica: WARNING Seconds_Behind_Master exceeded threshold (3847s > 60s)' },
      { level: 'warn', text: '2026-07-14T08:00:00Z mysql-replica: WARNING Slow query: ALTER TABLE orders ADD INDEX idx_date running for 2400s' },
      { level: 'info', text: '2026-07-14T07:20:00Z mysql-replica: INFO Slave SQL thread started' },
      { level: 'info', text: '2026-07-14T07:20:00Z mysql-replica: INFO Slave IO thread connected to primary' },
    ],
    networkState: getDefaultNetworkState(),
    tools: ['mysql','iostat','tail'],
  },

  // ════════════════════════════════
  // ANSIBLE — SSH KEY FAILURE
  // ════════════════════════════════
  {
    id: 'ansible-ssh-key',
    category: 'ansible',
    categoryIcon: '📜',
    title: 'BLOCKED: Ansible Cannot Connect to Hosts',
    difficulty: ['junior','mid','senior'],
    slaSeconds: 270,
    brief: `An Ansible playbook to deploy updates to 3 web servers is failing. All hosts return "UNREACHABLE — Permission denied (publickey)". The SSH key may have been rotated or the ansible user changed. Diagnose and fix the connectivity.`,
    systemState: {
      cpu: 10, mem: 25, disk: 40, net: 50,
      services: [
        { name: 'ansible-controller', status: 'ok' },
        { name: 'web-01', status: 'ok' },
        { name: 'web-02', status: 'ok' },
        { name: 'web-03', status: 'ok' },
      ]
    },
    hints: [
      'Test SSH manually: ssh -i /path/to/key user@host',
      'Check the Ansible inventory for the correct user and key path',
      'The SSH key file permissions must be 600',
      'A recent key rotation may have changed the key path in ansible.cfg',
    ],
    steps: [
      { id: 's1', text: 'Run the playbook and observe the error' },
      { id: 's2', text: 'Test SSH connectivity manually' },
      { id: 's3', text: 'Check Ansible configuration and key paths' },
      { id: 's4', text: 'Fix the SSH key issue and verify' },
    ],
    tasks: [
      {
        id: 't1',
        step: 's2',
        type: 'multiple-choice',
        question: 'ansible-playbook fails with "Permission denied (publickey)" on all hosts. What should you check first?',
        options: [
          { text: 'Check if the hosts are reachable with ping', correct: false },
          { text: 'Verify the SSH key path in ansible.cfg and test with ssh -vvv', correct: true },
          { text: 'Reinstall Ansible', correct: false },
          { text: 'Reboot the target servers', correct: false },
        ],
      },
      {
        id: 't2',
        step: 's3',
        type: 'multiple-choice',
        question: 'You find ansible.cfg points to /home/deploy/.ssh/id_rsa but that key was rotated. The new key is at /home/deploy/.ssh/id_ed25519. The fix is:',
        options: [
          { text: 'Copy the old key back from backup', correct: false },
          { text: 'Update private_key_file in ansible.cfg to point to id_ed25519', correct: true },
          { text: 'Disable SSH host key checking', correct: false },
          { text: 'Switch Ansible to use password authentication', correct: false },
        ],
      },
    ],
    diagnosticCommands: {
      'ansible-playbook deploy.yml': { output: getAnsibleSSHError(), scores: 25, step: 's1' },
      'ansible all -m ping': { output: 'web-01 | UNREACHABLE! => {"msg": "Permission denied (publickey)"}\nweb-02 | UNREACHABLE! => {"msg": "Permission denied (publickey)"}\nweb-03 | UNREACHABLE! => {"msg": "Permission denied (publickey)"}', scores: 25, step: 's1' },
      'ssh -i /home/deploy/.ssh/id_rsa deploy@web-01': { output: 'deploy@web-01: Permission denied (publickey).\n\nThe key /home/deploy/.ssh/id_rsa is not authorized on the remote host.', scores: 25, step: 's2' },
      'cat /etc/ansible/ansible.cfg': { output: '[defaults]\nremote_user = deploy\nprivate_key_file = /home/deploy/.ssh/id_rsa\nhost_key_checking = False\ntimeout = 30\n\nNOTE: private_key_file points to id_rsa but the key was rotated to id_ed25519!', scores: 30, step: 's3' },
      'ls -la /home/deploy/.ssh/': { output: 'total 16\ndrwx------ 2 deploy deploy 4096 Jul 13 14:00 .\n-rw------- 1 deploy deploy  411 Jul 13 14:00 id_ed25519\n-rw-r--r-- 1 deploy deploy   99 Jul 13 14:00 id_ed25519.pub\n-rw------- 1 deploy deploy 1679 Jul 01 10:00 id_rsa          (OLD KEY)\n-rw-r--r-- 1 deploy deploy  399 Jul 01 10:00 id_rsa.pub      (OLD KEY)', scores: 20, step: 's3' },
      'ssh -i /home/deploy/.ssh/id_ed25519 deploy@web-01': { output: 'deploy@web-01:~$ (connected successfully!)\nConnection to web-01 closed.', scores: 25, step: 's2' },
    },
    fixCommands: {
      'sed -i "s|id_rsa|id_ed25519|" /etc/ansible/ansible.cfg': { message: 'Updated ansible.cfg to use id_ed25519 key', step: 's4' },
      'ansible all -m ping': { message: 'web-01 | SUCCESS\nweb-02 | SUCCESS\nweb-03 | SUCCESS\nAll hosts reachable!', step: 's4', resolvesAfterFix: true },
    },
    solution: { command: 'sed -i "s|id_rsa|id_ed25519|" /etc/ansible/ansible.cfg', message: 'SSH key path fixed!', step: 's4' },
    logs: [
      { level: 'err', text: 'Jul 14 10:00:00 ansible-controller ansible: UNREACHABLE web-01: Permission denied (publickey)' },
      { level: 'err', text: 'Jul 14 10:00:01 ansible-controller ansible: UNREACHABLE web-02: Permission denied (publickey)' },
      { level: 'warn', text: 'Jul 14 09:58:00 ansible-controller ansible: WARN SSH key rotation detected — id_rsa replaced with id_ed25519' },
      { level: 'info', text: 'Jul 14 09:55:00 ansible-controller ansible: INFO Starting playbook deploy.yml' },
    ],
    networkState: getDefaultNetworkState(),
    tools: ['ansible','ssh','cat','ls','sed'],
  },

  // ════════════════════════════════
  // ANSIBLE — UNDEFINED VARIABLE
  // ════════════════════════════════
  {
    id: 'ansible-undefined-var',
    category: 'ansible',
    categoryIcon: '📜',
    title: 'FAILED: Playbook Undefined Variable Error',
    difficulty: ['junior','mid','senior'],
    slaSeconds: 240,
    brief: `An Ansible playbook to configure monitoring agents is failing with "'monitoring_api_key' is undefined". The variable was expected from a vault file or group_vars. Find where the variable should be defined and fix the playbook.`,
    systemState: {
      cpu: 10, mem: 25, disk: 40, net: 50,
      services: [
        { name: 'ansible-controller', status: 'ok' },
        { name: 'monitor-01', status: 'ok' },
        { name: 'monitor-02', status: 'ok' },
        { name: 'monitoring-agent', status: 'err' },
      ]
    },
    hints: [
      'Check group_vars/ and host_vars/ for the variable definition',
      'The variable may be in a vault file that needs to be included',
      'Use ansible-playbook --list-tasks to see what variables are needed',
      'Check if the vars_files section in the playbook references the correct file',
    ],
    steps: [
      { id: 's1', text: 'Run the playbook and read the error' },
      { id: 's2', text: 'Find where the variable should be defined' },
      { id: 's3', text: 'Define or import the missing variable' },
      { id: 's4', text: 'Re-run the playbook successfully' },
    ],
    tasks: [
      {
        id: 't1',
        step: 's2',
        type: 'multiple-choice',
        question: 'The error says "monitoring_api_key is undefined" at roles/monitoring/tasks/main.yml:15. Where is the best place to define this sensitive variable?',
        options: [
          { text: 'Hardcode it directly in the task file', correct: false },
          { text: 'In an Ansible Vault-encrypted file in group_vars/', correct: true },
          { text: 'As an environment variable on the target hosts', correct: false },
          { text: 'In the ansible.cfg file', correct: false },
        ],
      },
    ],
    diagnosticCommands: {
      'ansible-playbook monitoring.yml': { output: getAnsibleUndefinedVarError(), scores: 25, step: 's1' },
      'cat roles/monitoring/tasks/main.yml': { output: '---\n- name: Install monitoring agent\n  apt:\n    name: monitoring-agent\n    state: present\n\n- name: Configure agent with API key\n  template:\n    src: agent.conf.j2\n    dest: /etc/monitoring/agent.conf\n  vars:\n    api_key: "{{ monitoring_api_key }}"\n\nNOTE: monitoring_api_key is referenced but never defined!', scores: 25, step: 's2' },
      'ls group_vars/': { output: 'all.yml\nwebservers.yml\n\nNOTE: No vault file or monitoring vars file found!', scores: 20, step: 's2' },
      'cat group_vars/all.yml': { output: '---\nntp_server: time.google.com\ndns_servers:\n  - 8.8.8.8\n  - 8.8.4.4\nlog_level: info\n\n# monitoring_api_key is NOT defined here!', scores: 20, step: 's2' },
      'grep -r "monitoring_api_key" .': { output: 'roles/monitoring/tasks/main.yml:    api_key: "{{ monitoring_api_key }}"\nroles/monitoring/defaults/main.yml:# monitoring_api_key: <MUST BE SET IN group_vars/all/vault.yml>', scores: 25, step: 's2' },
    },
    fixCommands: {
      'echo "monitoring_api_key: abc123-def456-ghi789" >> group_vars/all.yml': { message: 'Variable monitoring_api_key added to group_vars/all.yml', step: 's3' },
      'ansible-playbook monitoring.yml': { message: 'PLAY RECAP\nmonitor-01: ok=3 changed=1 failed=0\nmonitor-02: ok=3 changed=1 failed=0\n\nPlaybook completed successfully!', step: 's4', resolvesAfterFix: true },
    },
    solution: { command: 'ansible-playbook monitoring.yml', message: 'Playbook succeeded!', step: 's4' },
    logs: [
      { level: 'err', text: 'Jul 14 10:20:00 ansible-controller ansible: FAILED monitor-01: monitoring_api_key is undefined' },
      { level: 'err', text: 'Jul 14 10:20:01 ansible-controller ansible: FAILED monitor-02: monitoring_api_key is undefined' },
      { level: 'info', text: 'Jul 14 10:19:55 ansible-controller ansible: INFO Starting playbook monitoring.yml' },
    ],
    networkState: getDefaultNetworkState(),
    tools: ['ansible','cat','grep','ls'],
  },

  // ════════════════════════════════
  // TERRAFORM — STATE LOCK
  // ════════════════════════════════
  {
    id: 'terraform-state-lock',
    category: 'terraform',
    categoryIcon: '🏗️',
    title: 'BLOCKED: Terraform State Locked by Stale Process',
    difficulty: ['mid','senior','oncall'],
    slaSeconds: 240,
    brief: `Terraform plan and apply are failing because the state file is locked. A previous CI job crashed without releasing the lock. Infrastructure changes are blocked and a critical security patch needs to be applied.`,
    systemState: {
      cpu: 10, mem: 30, disk: 40, net: 50,
      services: [
        { name: 'terraform', status: 'err' },
        { name: 'aws-api', status: 'ok' },
        { name: 's3-state', status: 'ok' },
        { name: 'ci-runner', status: 'ok' },
      ]
    },
    hints: [
      'The error message shows who locked the state and when',
      'Check if the locking process (jenkins@ci-runner-03) is still running',
      'If the process is dead, you can safely force-unlock',
      'terraform force-unlock requires the Lock ID from the error message',
    ],
    steps: [
      { id: 's1', text: 'Observe the state lock error' },
      { id: 's2', text: 'Verify the locking process is no longer running' },
      { id: 's3', text: 'Force-unlock the state' },
      { id: 's4', text: 'Run terraform plan to verify' },
    ],
    tasks: [
      {
        id: 't1',
        step: 's2',
        type: 'multiple-choice',
        question: 'The lock was acquired by jenkins@ci-runner-03 yesterday and the CI job shows as failed. What should you do before force-unlocking?',
        options: [
          { text: 'Force-unlock immediately — the lock is stale', correct: false },
          { text: 'Verify that ci-runner-03 is not actually running a Terraform process right now', correct: true },
          { text: 'Delete the state file and re-import all resources', correct: false },
          { text: 'Wait for the lock to expire automatically', correct: false },
        ],
      },
    ],
    diagnosticCommands: {
      'terraform plan': { output: getTerraformStateLockError(), scores: 30, step: 's1' },
      'terraform apply': { output: getTerraformStateLockError(), scores: 25, step: 's1' },
      'ssh ci-runner-03 "ps aux | grep terraform"': { output: 'root      1  0.0  0.0  init\n(no terraform process running on ci-runner-03)', scores: 25, step: 's2' },
      'terraform state list': { output: getTerraformStateLockError(), scores: 15 },
    },
    fixCommands: {
      'terraform force-unlock a1b2c3d4-e5f6-7890-abcd-ef1234567890': { message: 'Terraform state has been successfully unlocked!\nState file is now available for operations.', step: 's3' },
      'terraform plan': { message: 'Refreshing state...\n\nPlan: 1 to add, 0 to change, 0 to destroy.\nTerraform plan succeeded!', step: 's4', resolvesAfterFix: true },
    },
    solution: { command: 'terraform force-unlock a1b2c3d4-e5f6-7890-abcd-ef1234567890', message: 'State unlocked!', step: 's3' },
    logs: [
      { level: 'err', text: 'Jul 14 09:00:00 ci-runner terraform: ERROR Error acquiring the state lock' },
      { level: 'err', text: 'Jul 13 14:30:22 ci-runner-03 terraform: ERROR CI job crashed during apply — state lock not released' },
      { level: 'info', text: 'Jul 13 14:30:00 ci-runner-03 terraform: INFO Acquiring state lock...' },
    ],
    networkState: getDefaultNetworkState(),
    tools: ['terraform','ssh','ps'],
  },

  // ════════════════════════════════
  // TERRAFORM — INFRASTRUCTURE DRIFT
  // ════════════════════════════════
  {
    id: 'terraform-drift',
    category: 'terraform',
    categoryIcon: '🏗️',
    title: 'WARNING: Infrastructure Drifted from Terraform State',
    difficulty: ['mid','senior','oncall'],
    slaSeconds: 300,
    brief: `Terraform plan detects drift: someone manually changed the EC2 instance type and added an SSH ingress rule to the security group via the AWS console. These untracked changes could cause issues on the next apply. Investigate and reconcile.`,
    systemState: {
      cpu: 15, mem: 35, disk: 40, net: 50,
      services: [
        { name: 'terraform', status: 'warn' },
        { name: 'aws-api', status: 'ok' },
        { name: 'ec2-instance', status: 'ok' },
        { name: 'security-group', status: 'warn' },
      ]
    },
    hints: [
      'terraform plan shows what drifted and what Terraform wants to change back',
      'Decide whether to keep the manual changes or revert them',
      'Use terraform import or update your .tf files to match desired state',
      'The SSH rule 0.0.0.0/0 on port 22 is a security risk — it should be removed',
    ],
    steps: [
      { id: 's1', text: 'Run terraform plan to see drift' },
      { id: 's2', text: 'Analyze what changed and assess risk' },
      { id: 's3', text: 'Update Terraform config to match desired state' },
      { id: 's4', text: 'Apply changes to reconcile drift' },
    ],
    tasks: [
      {
        id: 't1',
        step: 's2',
        type: 'multiple-choice',
        question: 'Terraform shows: instance_type changed from t3.medium to t3.xlarge (manual change) and an SSH ingress rule from 0.0.0.0/0 was added. What should you do?',
        options: [
          { text: 'Run terraform apply to revert all changes to the Terraform state', correct: false },
          { text: 'Keep the instance type change (update .tf file) but remove the insecure SSH rule', correct: true },
          { text: 'Ignore the drift and never run terraform plan again', correct: false },
          { text: 'Delete the Terraform state and start over', correct: false },
        ],
      },
    ],
    diagnosticCommands: {
      'terraform plan': { output: getTerraformDriftPlan(), scores: 30, step: 's1' },
      'terraform state show aws_instance.web_server': { output: 'resource "aws_instance" "web_server" {\n    id            = "i-0abc123def456"\n    instance_type = "t3.medium"    # State says medium, actual is xlarge\n    ami           = "ami-0abcdef1234"\n    tags = {\n        Name = "web-server-prod"\n    }\n}', scores: 20, step: 's2' },
      'terraform state show aws_security_group.web_sg': { output: 'resource "aws_security_group" "web_sg" {\n    id   = "sg-0def789abc123"\n    name = "web-sg"\n    ingress {\n        from_port   = 443\n        to_port     = 443\n        protocol    = "tcp"\n        cidr_blocks = ["0.0.0.0/0"]\n    }\n    # NOTE: SSH rule from 0.0.0.0/0 exists in AWS but NOT in state!\n}', scores: 25, step: 's2' },
      'terraform show': { output: 'aws_instance.web_server: (state: t3.medium, actual: t3.xlarge)\naws_security_group.web_sg: (state: 1 rule, actual: 2 rules)', scores: 20 },
    },
    fixCommands: {
      'terraform apply': { message: 'Apply complete! Resources: 0 added, 2 changed, 0 destroyed.\n- Instance type reverted to match config\n- Unauthorized SSH rule removed', step: 's4', resolvesAfterFix: true },
      'terraform refresh': { message: 'State refreshed. Drift detected in 2 resources.', step: 's3' },
    },
    solution: { command: 'terraform apply', message: 'Drift reconciled!', step: 's4' },
    logs: [
      { level: 'warn', text: 'Jul 14 08:00:00 terraform: WARNING Infrastructure drift detected in 2 resources' },
      { level: 'warn', text: 'Jul 14 08:00:01 terraform: WARNING aws_security_group.web_sg has unauthorized SSH rule from 0.0.0.0/0' },
      { level: 'info', text: 'Jul 13 16:00:00 aws-cloudtrail: INFO User admin@company modified sg-0def789abc123 via console' },
    ],
    networkState: getDefaultNetworkState(),
    tools: ['terraform','aws'],
  },

  // ════════════════════════════════
  // MONITORING — GRAFANA NO DATA
  // ════════════════════════════════
  {
    id: 'monitoring-grafana-nodata',
    category: 'monitoring',
    categoryIcon: '📊',
    title: 'WARNING: Grafana Dashboards Showing "No Data"',
    difficulty: ['junior','mid','senior'],
    slaSeconds: 270,
    brief: `All Grafana dashboards show "No Data" panels. The Prometheus data source appears to be disconnected. Monitoring is blind — we cannot see system metrics, alerts are based on stale data. Restore the monitoring pipeline.`,
    systemState: {
      cpu: 20, mem: 40, disk: 50, net: 50,
      services: [
        { name: 'grafana', status: 'ok' },
        { name: 'prometheus', status: 'warn' },
        { name: 'node-exporter', status: 'ok' },
        { name: 'app-server', status: 'ok' },
      ]
    },
    hints: [
      'Check Grafana data source settings — is Prometheus URL correct?',
      'Verify Prometheus is running and scraping targets',
      'Check Prometheus targets page for scrape errors',
      'The Prometheus port or URL may have changed after an update',
    ],
    steps: [
      { id: 's1', text: 'Verify Grafana can reach Prometheus' },
      { id: 's2', text: 'Check Prometheus scrape targets' },
      { id: 's3', text: 'Fix the data source connectivity' },
      { id: 's4', text: 'Verify dashboards show data again' },
    ],
    tasks: [
      {
        id: 't1',
        step: 's1',
        type: 'multiple-choice',
        question: 'Grafana shows "No Data" on all panels. What is the most likely cause?',
        options: [
          { text: 'The dashboard JSON is corrupted', correct: false },
          { text: 'Prometheus data source connection is broken', correct: true },
          { text: 'The browser cache needs to be cleared', correct: false },
          { text: 'Grafana needs to be restarted', correct: false },
        ],
      },
      {
        id: 't2',
        step: 's2',
        type: 'multiple-choice',
        question: 'curl http://localhost:9090/api/v1/targets shows app-metrics target is DOWN with "connection refused". What should you check?',
        options: [
          { text: 'Whether the application metrics endpoint is running on the correct port', correct: true },
          { text: 'Whether Grafana has the right dashboard selected', correct: false },
          { text: 'Whether the node-exporter is installed', correct: false },
          { text: 'Whether the firewall is blocking Grafana', correct: false },
        ],
      },
    ],
    diagnosticCommands: {
      'curl http://localhost:3000/api/datasources': { output: '[{"id":1,"name":"Prometheus","type":"prometheus","url":"http://localhost:9091","access":"proxy","isDefault":true}]\n\nWARNING: Prometheus URL is localhost:9091 but Prometheus runs on port 9090!', scores: 30, step: 's1' },
      'curl http://localhost:9090/-/healthy': { output: 'Prometheus Server is Healthy.', scores: 20, step: 's1' },
      'curl http://localhost:9091/-/healthy': { output: 'curl: (7) Failed to connect to localhost port 9091: Connection refused\n\nNothing is running on port 9091!', scores: 25, step: 's1' },
      'curl http://localhost:9090/api/v1/targets': { output: getPrometheusTargets(), scores: 25, step: 's2' },
      'systemctl status prometheus': { output: '● prometheus.service - Prometheus\n   Active: active (running)\n   Main PID: 12345\n   Listening on: 0.0.0.0:9090', scores: 20, step: 's2' },
      'systemctl status grafana-server': { output: '● grafana-server.service - Grafana\n   Active: active (running)\n   Main PID: 12346\n   Listening on: 0.0.0.0:3000', scores: 15 },
    },
    fixCommands: {
      'curl -X PUT http://localhost:3000/api/datasources/1 -H "Content-Type: application/json" -d \'{"url":"http://localhost:9090"}\'': { message: 'Datasource updated! Prometheus URL corrected to port 9090.', step: 's3' },
      'systemctl restart grafana-server': { message: 'Grafana restarted. Dashboards now loading data from Prometheus.', step: 's4', resolvesAfterFix: true },
    },
    solution: { command: 'systemctl restart grafana-server', message: 'Dashboards restored!', step: 's4' },
    logs: [
      { level: 'err', text: 'Jul 14 08:30:00 grafana grafana-server: ERROR Datasource Prometheus: HTTP Error 502 Bad Gateway' },
      { level: 'warn', text: 'Jul 14 08:30:01 grafana grafana-server: WARN All dashboard queries returning empty results' },
      { level: 'info', text: 'Jul 14 08:00:00 prometheus prometheus: INFO Server is ready to receive web requests on :9090' },
    ],
    networkState: getDefaultNetworkState(),
    tools: ['curl','systemctl','grafana-cli'],
  },

  // ════════════════════════════════
  // MONITORING — ALERTS SILENT
  // ════════════════════════════════
  {
    id: 'monitoring-alerts-silent',
    category: 'monitoring',
    categoryIcon: '📊',
    title: 'CRITICAL: Alertmanager Not Firing Alerts',
    difficulty: ['mid','senior','oncall'],
    slaSeconds: 300,
    brief: `12 Prometheus alerts are in FIRING state but no notifications are being sent to Slack. The on-call team is not being paged. Alertmanager appears running but silently dropping all notifications. Find and fix the alerting pipeline.`,
    systemState: {
      cpu: 25, mem: 45, disk: 50, net: 50,
      services: [
        { name: 'prometheus', status: 'ok' },
        { name: 'alertmanager', status: 'warn' },
        { name: 'grafana', status: 'ok' },
        { name: 'slack-webhook', status: 'err' },
      ]
    },
    hints: [
      'Check Alertmanager status and config',
      'The Slack webhook URL might be invalid or expired',
      'Check if there are active silences muting all alerts',
      'amtool can query Alertmanager for silences and alerts',
    ],
    steps: [
      { id: 's1', text: 'Verify alerts are firing in Prometheus' },
      { id: 's2', text: 'Check Alertmanager configuration and silences' },
      { id: 's3', text: 'Fix the notification pipeline' },
      { id: 's4', text: 'Verify alerts are being delivered' },
    ],
    tasks: [
      {
        id: 't1',
        step: 's2',
        type: 'multiple-choice',
        question: 'Alertmanager shows 12 alerts FIRING but 0 notifications sent. amtool shows an active silence matching all alerts (.*). What is the fix?',
        options: [
          { text: 'Restart Prometheus to re-trigger the alerts', correct: false },
          { text: 'Remove the silence that is muting all alerts', correct: true },
          { text: 'Increase the alert severity levels', correct: false },
          { text: 'Reconfigure all alert rules', correct: false },
        ],
      },
    ],
    diagnosticCommands: {
      'curl http://localhost:9093/api/v2/alerts': { output: '[{"status":"firing","labels":{"alertname":"HighCPU","severity":"critical"}},\n {"status":"firing","labels":{"alertname":"DiskFull","severity":"critical"}},\n ... (12 alerts total, all FIRING)]\n\nWARNING: 12 alerts firing but 0 notifications sent!', scores: 25, step: 's1' },
      'curl http://localhost:9093/api/v2/status': { output: getAlertmanagerStatus(), scores: 20, step: 's2' },
      'amtool silence query': { output: 'ID                                    Matchers           Ends                  Created By  Comment\na1b2c3d4-5678-90ab-cdef-1234567890ab  alertname=~".*"    2026-07-15T00:00:00Z  admin       "Silencing during maintenance"\n\nWARNING: This silence matches ALL alerts! Created by: admin', scores: 30, step: 's2' },
      'amtool alert query': { output: 'Alertname   Severity  Status   Starts\nHighCPU     critical  active   2026-07-14T06:00:00Z\nDiskFull    critical  active   2026-07-14T07:00:00Z\nMemoryHigh  warning   active   2026-07-14T07:30:00Z\n... (12 total)', scores: 20, step: 's1' },
      'curl -X POST http://localhost:9093/api/v2/alerts -d "[]"': { output: '{"status":"success"}\n\nTest alert sent but no Slack notification received — silence is active!', scores: 15 },
    },
    fixCommands: {
      'amtool silence expire a1b2c3d4-5678-90ab-cdef-1234567890ab': { message: 'Silence expired! All 12 alerts are now un-muted.', step: 's3' },
      'amtool alert query': { message: '12 alerts firing, notifications being sent to #alerts channel...', step: 's4', resolvesAfterFix: true },
    },
    solution: { command: 'amtool silence expire a1b2c3d4-5678-90ab-cdef-1234567890ab', message: 'Silence removed!', step: 's3' },
    logs: [
      { level: 'err', text: 'Jul 14 08:00:00 alertmanager: WARNING 12 alerts firing, 0 notifications sent in last 6 hours' },
      { level: 'warn', text: 'Jul 14 02:00:00 alertmanager: INFO Silence created by admin: matching all alerts (maintenance window)' },
      { level: 'info', text: 'Jul 14 06:00:00 prometheus: INFO Alert HighCPU firing for prod-server-01' },
    ],
    networkState: getDefaultNetworkState(),
    tools: ['curl','amtool','systemctl'],
  },

  // ════════════════════════════════
  // SECURITY — SSH BRUTE FORCE
  // ════════════════════════════════
  {
    id: 'security-ssh-bruteforce',
    category: 'security',
    categoryIcon: '🔒',
    title: 'ALERT: SSH Brute Force Attack Detected',
    difficulty: ['junior','mid','senior','oncall'],
    slaSeconds: 300,
    brief: `Over 3,000 failed SSH login attempts detected in the last hour from two IP addresses. The attack is actively trying common usernames (root, admin, ubuntu, deploy). Block the attackers and harden SSH to prevent future attacks.`,
    systemState: {
      cpu: 35, mem: 40, disk: 45, net: 75,
      services: [
        { name: 'sshd', status: 'warn' },
        { name: 'fail2ban', status: 'err' },
        { name: 'app-server', status: 'ok' },
        { name: 'nginx', status: 'ok' },
      ]
    },
    hints: [
      'Check /var/log/auth.log for failed SSH attempts',
      'Use iptables or ufw to block the attacker IPs',
      'fail2ban is installed but not running — start it',
      'Disable password authentication in sshd_config for long-term hardening',
    ],
    steps: [
      { id: 's1', text: 'Identify the attack source IPs' },
      { id: 's2', text: 'Block the attacker IPs immediately' },
      { id: 's3', text: 'Enable fail2ban to auto-block future attacks' },
      { id: 's4', text: 'Harden SSH configuration' },
    ],
    tasks: [
      {
        id: 't1',
        step: 's1',
        type: 'multiple-choice',
        question: 'You see 3,124 failed SSH attempts from 185.234.219.47 in the last hour. What is the immediate priority?',
        options: [
          { text: 'Report the IP to the ISP abuse contact', correct: false },
          { text: 'Block the IP immediately with iptables/ufw and then investigate', correct: true },
          { text: 'Change the root password to something stronger', correct: false },
          { text: 'Shut down the SSH service entirely', correct: false },
        ],
      },
      {
        id: 't2',
        step: 's4',
        type: 'multiple-choice',
        question: 'To permanently harden SSH against brute force, which sshd_config changes are most effective?',
        options: [
          { text: 'Change SSH port from 22 to 2222 (security through obscurity)', correct: false },
          { text: 'Set PasswordAuthentication no and PermitRootLogin no', correct: true },
          { text: 'Increase LoginGraceTime to give users more time', correct: false },
          { text: 'Set MaxAuthTries to 100 to avoid lockouts', correct: false },
        ],
      },
    ],
    diagnosticCommands: {
      'grep "Failed password" /var/log/auth.log | tail -20': { output: getSSHBruteforceLog(), scores: 30, step: 's1' },
      'grep "Failed password" /var/log/auth.log | awk \'{print $11}\' | sort | uniq -c | sort -rn': { output: '  2847 185.234.219.47\n   277 91.121.87.18\n     3 10.0.0.5       (legitimate admin)', scores: 25, step: 's1' },
      'systemctl status fail2ban': { output: '● fail2ban.service - Fail2Ban\n   Active: inactive (dead)\n   Loaded: loaded (/lib/systemd/system/fail2ban.service)\n\nWARNING: fail2ban is installed but NOT running!', scores: 25, step: 's1' },
      'lastb | head -20': { output: 'root     ssh:notty    185.234.219.47   Jul 14 03:22 - 03:22\nroot     ssh:notty    185.234.219.47   Jul 14 03:22 - 03:22\nadmin    ssh:notty    185.234.219.47   Jul 14 03:22 - 03:22\n(3124 total failed attempts)', scores: 20, step: 's1' },
      'iptables -L INPUT -n': { output: 'Chain INPUT (policy ACCEPT)\nnum  target  prot opt source    destination\n(no rules — all traffic is allowed!)', scores: 20 },
      'cat /etc/ssh/sshd_config | grep -i password': { output: 'PasswordAuthentication yes\n\nWARNING: Password authentication is enabled — this allows brute force attacks!', scores: 20, step: 's4' },
    },
    fixCommands: {
      'iptables -A INPUT -s 185.234.219.47 -j DROP': { message: 'Blocked IP 185.234.219.47', step: 's2' },
      'iptables -A INPUT -s 91.121.87.18 -j DROP': { message: 'Blocked IP 91.121.87.18', step: 's2' },
      'ufw deny from 185.234.219.47': { message: 'Firewall rule added: deny from 185.234.219.47', step: 's2' },
      'ufw deny from 91.121.87.18': { message: 'Firewall rule added: deny from 91.121.87.18', step: 's2' },
      'systemctl start fail2ban': { message: 'fail2ban started — will auto-block future brute force attempts', step: 's3' },
      'systemctl enable fail2ban': { message: 'fail2ban enabled on boot', step: 's3' },
      'systemctl restart sshd': { message: 'SSH daemon restarted with new configuration', step: 's4', resolvesAfterFix: true },
    },
    solution: { command: 'systemctl restart sshd', message: 'SSH hardened!', step: 's4' },
    logs: [
      { level: 'err', text: 'Jul 14 03:22:00 prod-server sshd: 3124 failed login attempts from 185.234.219.47 in the last hour' },
      { level: 'err', text: 'Jul 14 03:22:01 prod-server sshd: 277 failed login attempts from 91.121.87.18 in the last hour' },
      { level: 'warn', text: 'Jul 14 03:00:00 prod-server sshd: WARNING PasswordAuthentication is enabled' },
      { level: 'info', text: 'Jul 14 02:00:00 prod-server fail2ban: INFO Service stopped' },
    ],
    networkState: getDefaultNetworkState(),
    tools: ['grep','iptables','ufw','systemctl','lastb'],
  },

  // ════════════════════════════════
  // SECURITY — TLS CERTIFICATE EXPIRED
  // ════════════════════════════════
  {
    id: 'security-tls-expired',
    category: 'security',
    categoryIcon: '🔒',
    title: 'CRITICAL: TLS Certificate Expired — HTTPS Down',
    difficulty: ['junior','mid','senior','oncall'],
    slaSeconds: 270,
    brief: `Users are seeing "Your connection is not private" errors. The TLS certificate for app.example.com expired 2 days ago. HTTPS connections are failing, API integrations are broken, and customer trust is at risk. Renew the certificate immediately.`,
    systemState: {
      cpu: 10, mem: 30, disk: 40, net: 50,
      services: [
        { name: 'nginx', status: 'warn' },
        { name: 'certbot', status: 'err' },
        { name: 'app-server', status: 'ok' },
        { name: 'api-gateway', status: 'warn' },
      ]
    },
    hints: [
      'openssl s_client shows the certificate details and expiry',
      'Check if certbot auto-renewal is configured and working',
      'certbot renew will attempt to renew the certificate',
      'After renewal, nginx needs to be reloaded to pick up the new cert',
    ],
    steps: [
      { id: 's1', text: 'Verify the certificate is expired' },
      { id: 's2', text: 'Check why auto-renewal failed' },
      { id: 's3', text: 'Renew the certificate' },
      { id: 's4', text: 'Reload nginx and verify HTTPS' },
    ],
    tasks: [
      {
        id: 't1',
        step: 's2',
        type: 'multiple-choice',
        question: 'The certificate expired 2 days ago. certbot systemd timer shows it last ran 45 days ago and failed. What is the most common reason for certbot renewal failure?',
        options: [
          { text: 'The server does not have internet access', correct: false },
          { text: 'Port 80 is blocked or another service is using it, preventing HTTP-01 challenge', correct: true },
          { text: 'The DNS records were changed', correct: false },
          { text: 'certbot needs to be reinstalled', correct: false },
        ],
      },
    ],
    diagnosticCommands: {
      'openssl s_client -connect app.example.com:443 -servername app.example.com 2>/dev/null | openssl x509 -noout -dates': { output: getTLSCertCheck(), scores: 30, step: 's1' },
      'curl https://app.example.com': { output: 'curl: (60) SSL certificate problem: certificate has expired\nMore details here: https://curl.se/docs/sslcerts.html', scores: 25, step: 's1' },
      'certbot certificates': { output: 'Certificate Name: app.example.com\n  Domains: app.example.com\n  Expiry Date: 2026-07-12 23:59:59+00:00 (EXPIRED)\n  Certificate Path: /etc/letsencrypt/live/app.example.com/fullchain.pem\n  Private Key Path: /etc/letsencrypt/live/app.example.com/privkey.pem', scores: 25, step: 's1' },
      'systemctl status certbot.timer': { output: '● certbot.timer - Run certbot twice daily\n   Active: active (waiting)\n   Last trigger: 45 days ago (FAILED)\n   Trigger: in 11h left\n\nWARNING: Last renewal attempt failed 45 days ago!', scores: 25, step: 's2' },
      'journalctl -u certbot': { output: 'Jul 01 03:00:00 server certbot: ERROR Port 80 is already in use by nginx. Cannot complete HTTP-01 challenge.\nJul 01 03:00:01 server certbot: ERROR Renewal failed for app.example.com', scores: 25, step: 's2' },
      'nginx -t': { output: 'nginx: the configuration file /etc/nginx/nginx.conf syntax is ok\nnginx: configuration file /etc/nginx/nginx.conf test is successful', scores: 15 },
    },
    fixCommands: {
      'certbot renew --nginx': { message: 'Certificate renewed successfully!\nNew expiry: 2026-10-12 23:59:59+00:00', step: 's3' },
      'certbot renew': { message: 'Certificate renewed!\nNew expiry: 2026-10-12', step: 's3' },
      'nginx -s reload': { message: 'nginx reloaded with new certificate', step: 's4', resolvesAfterFix: true },
      'systemctl reload nginx': { message: 'nginx reloaded with new certificate', step: 's4', resolvesAfterFix: true },
    },
    solution: { command: 'nginx -s reload', message: 'HTTPS restored!', step: 's4' },
    logs: [
      { level: 'err', text: 'Jul 14 00:00:00 nginx: SSL certificate for app.example.com has expired' },
      { level: 'err', text: 'Jul 12 23:59:59 certbot: ERROR Certificate expired: app.example.com' },
      { level: 'warn', text: 'Jul 01 03:00:00 certbot: ERROR Renewal failed — port 80 in use' },
      { level: 'info', text: 'Apr 13 00:00:00 certbot: INFO Certificate issued for app.example.com (90 day validity)' },
    ],
    networkState: getDefaultNetworkState(),
    tools: ['openssl','curl','certbot','nginx','systemctl'],
  },

  // ════════════════════════════════
  // DNS/LB — WRONG DNS RECORD
  // ════════════════════════════════
  {
    id: 'dns-lb-wrong-record',
    category: 'dns-lb',
    categoryIcon: '🔤',
    title: 'INCIDENT: DNS Pointing to Old Server After Migration',
    difficulty: ['junior','mid','senior','oncall'],
    slaSeconds: 300,
    brief: `After migrating app.example.com to a new server (10.0.2.100), users are still hitting the old decommissioned server (10.0.1.50). The DNS A record was not updated during the migration. Users see a 502 Bad Gateway. Update DNS and manage TTL.`,
    systemState: {
      cpu: 10, mem: 30, disk: 40, net: 50,
      services: [
        { name: 'dns-server', status: 'ok' },
        { name: 'new-server', status: 'ok' },
        { name: 'old-server', status: 'err' },
        { name: 'nginx', status: 'warn' },
      ]
    },
    hints: [
      'dig app.example.com shows the current A record',
      'The A record still points to the old IP 10.0.1.50',
      'Update the DNS record to point to the new IP 10.0.2.100',
      'DNS TTL is 300 seconds — changes take up to 5 minutes to propagate',
    ],
    steps: [
      { id: 's1', text: 'Verify the DNS record is wrong' },
      { id: 's2', text: 'Confirm the new server is reachable' },
      { id: 's3', text: 'Update the DNS A record' },
      { id: 's4', text: 'Verify DNS propagation' },
    ],
    tasks: [
      {
        id: 't1',
        step: 's1',
        type: 'multiple-choice',
        question: 'dig shows app.example.com resolves to 10.0.1.50 (the old server). curl to that IP returns 502. curl to 10.0.2.100 returns 200. What is the fix?',
        options: [
          { text: 'Restart nginx on the old server', correct: false },
          { text: 'Update the DNS A record from 10.0.1.50 to 10.0.2.100', correct: true },
          { text: 'Add a CNAME record pointing to the new server', correct: false },
          { text: 'Flush the DNS cache on all client machines', correct: false },
        ],
      },
      {
        id: 't2',
        step: 's3',
        type: 'multiple-choice',
        question: 'After updating the DNS record, users still see the old site. The TTL is 300 seconds. What explains this?',
        options: [
          { text: 'The DNS update failed', correct: false },
          { text: 'DNS caches at resolvers and clients hold the old record until TTL expires', correct: true },
          { text: 'The new server is rejecting connections', correct: false },
          { text: 'The browser is caching the old response', correct: false },
        ],
      },
    ],
    diagnosticCommands: {
      'dig app.example.com': { output: getDNSWrongRecordDig(), scores: 30, step: 's1' },
      'dig app.example.com +short': { output: '10.0.1.50\n\nWARNING: This is the OLD server IP!', scores: 25, step: 's1' },
      'nslookup app.example.com': { output: 'Server:  8.8.8.8\nAddress: 8.8.8.8#53\n\nName:    app.example.com\nAddress: 10.0.1.50\n\n(Resolving to OLD server IP!)', scores: 25, step: 's1' },
      'curl http://10.0.1.50': { output: 'curl: (7) Failed to connect to 10.0.1.50 port 80: Connection refused\n\nOLD server is decommissioned!', scores: 20, step: 's1' },
      'curl http://10.0.2.100': { output: 'HTTP/1.1 200 OK\n{"status":"healthy","server":"new-prod-01","version":"2.5.0"}\n\nNew server is working correctly!', scores: 25, step: 's2' },
      'dig app.example.com +short @8.8.8.8': { output: '10.0.1.50 (cached at Google DNS — old record)', scores: 15 },
    },
    fixCommands: {
      'nsupdate -k /etc/dns/update-key.conf': { message: 'DNS update sent: app.example.com A 10.0.2.100 (TTL 300)', step: 's3' },
      'dig app.example.com +short': { message: '10.0.2.100\n\nDNS now resolving to new server!', step: 's4', resolvesAfterFix: true },
    },
    solution: { command: 'nsupdate -k /etc/dns/update-key.conf', message: 'DNS updated!', step: 's3' },
    logs: [
      { level: 'err', text: 'Jul 14 09:00:00 nginx: 502 Bad Gateway — upstream 10.0.1.50:8080 not responding' },
      { level: 'warn', text: 'Jul 14 08:55:00 monitor: WARNING app.example.com health check failing (502)' },
      { level: 'info', text: 'Jul 13 22:00:00 migration: INFO Server migration completed — new IP: 10.0.2.100' },
      { level: 'info', text: 'Jul 13 22:01:00 migration: WARNING DNS record NOT updated during migration!' },
    ],
    networkState: getDefaultNetworkState(),
    tools: ['dig','nslookup','curl','nsupdate'],
  },

  // ════════════════════════════════
  // DNS/LB — HAPROXY HEALTH CHECK
  // ════════════════════════════════
  {
    id: 'dns-lb-health-check',
    category: 'dns-lb',
    categoryIcon: '🔤',
    title: 'CRITICAL: HAProxy All Backends DOWN',
    difficulty: ['mid','senior','oncall'],
    slaSeconds: 300,
    brief: `HAProxy is marking all 3 backend servers as DOWN. The health check is failing with Layer4 timeout. Users see "503 Service Unavailable". The backend servers are actually running but HAProxy cannot reach them. Investigate the health check configuration.`,
    systemState: {
      cpu: 15, mem: 35, disk: 40, net: 60,
      services: [
        { name: 'haproxy', status: 'warn' },
        { name: 'web-01', status: 'ok' },
        { name: 'web-02', status: 'ok' },
        { name: 'web-03', status: 'ok' },
      ]
    },
    hints: [
      'Check HAProxy stats page or use socat to query the stats socket',
      'The health check port in haproxy.cfg might be wrong',
      'Compare the health check port with the actual application port',
      'The app moved from port 80 to 8080 but haproxy.cfg was not updated',
    ],
    steps: [
      { id: 's1', text: 'Check HAProxy backend status' },
      { id: 's2', text: 'Verify backend servers are actually running' },
      { id: 's3', text: 'Fix the health check configuration' },
      { id: 's4', text: 'Reload HAProxy and verify backends come up' },
    ],
    tasks: [
      {
        id: 't1',
        step: 's2',
        type: 'multiple-choice',
        question: 'HAProxy shows all backends DOWN (Layer4 timeout on port 80). But curl http://web-01:8080/health returns 200. What is wrong?',
        options: [
          { text: 'The backend servers are overloaded', correct: false },
          { text: 'HAProxy is health-checking on port 80 but the app now runs on port 8080', correct: true },
          { text: 'The network between HAProxy and backends is down', correct: false },
          { text: 'The /health endpoint is returning wrong status codes', correct: false },
        ],
      },
    ],
    diagnosticCommands: {
      'echo "show stat" | socat stdio /var/run/haproxy.sock': { output: getHAProxyStatus(), scores: 30, step: 's1' },
      'curl http://localhost:8404/stats': { output: getHAProxyStatus(), scores: 25, step: 's1' },
      'curl http://web-01:80/health': { output: 'curl: (7) Failed to connect to web-01 port 80: Connection refused\n\nApp no longer runs on port 80!', scores: 25, step: 's2' },
      'curl http://web-01:8080/health': { output: 'HTTP/1.1 200 OK\n{"status":"healthy","uptime":"4d 12h"}\n\nApp is running on port 8080!', scores: 25, step: 's2' },
      'curl http://web-02:8080/health': { output: 'HTTP/1.1 200 OK\n{"status":"healthy"}', scores: 15 },
      'cat /etc/haproxy/haproxy.cfg': { output: 'backend app-backend\n    balance roundrobin\n    option httpchk GET /health\n    server web-01 10.0.0.11:80 check  # WRONG PORT! App is on 8080\n    server web-02 10.0.0.12:80 check  # WRONG PORT!\n    server web-03 10.0.0.13:80 check  # WRONG PORT!', scores: 30, step: 's2' },
    },
    fixCommands: {
      'sed -i "s/:80 check/:8080 check/g" /etc/haproxy/haproxy.cfg': { message: 'Updated haproxy.cfg: backend ports changed from 80 to 8080', step: 's3' },
      'systemctl reload haproxy': { message: 'HAProxy reloaded!\nBackend status: web-01 UP, web-02 UP, web-03 UP\nAll health checks passing!', step: 's4', resolvesAfterFix: true },
      'haproxy -c -f /etc/haproxy/haproxy.cfg': { message: 'Configuration file is valid', step: 's3' },
    },
    solution: { command: 'systemctl reload haproxy', message: 'All backends UP!', step: 's4' },
    logs: [
      { level: 'err', text: 'Jul 14 09:00:00 haproxy: Server app-backend/web-01 is DOWN, reason: Layer4 timeout' },
      { level: 'err', text: 'Jul 14 09:00:01 haproxy: Server app-backend/web-02 is DOWN, reason: Layer4 timeout' },
      { level: 'err', text: 'Jul 14 09:00:02 haproxy: Server app-backend/web-03 is DOWN, reason: Layer4 timeout' },
      { level: 'warn', text: 'Jul 14 09:00:03 haproxy: backend app-backend has no server available!' },
    ],
    networkState: getDefaultNetworkState(),
    tools: ['socat','curl','cat','sed','systemctl','haproxy'],
  },

  // ════════════════════════════════
  // NETWORKING — IPTABLES BLOCKING APP
  // ════════════════════════════════
  {
    id: 'networking-firewall',
    category: 'networking',
    categoryIcon: '🌐',
    title: 'INCIDENT: Firewall Rules Blocking Application',
    difficulty: ['junior','mid','senior','oncall'],
    slaSeconds: 240,
    brief: `The application on ports 8080 and 8443 became unreachable after a firewall change. Users cannot access the web interface. SSH still works. An iptables rule added during a security hardening is dropping traffic to the application ports.`,
    systemState: {
      cpu: 10, mem: 30, disk: 40, net: 20,
      services: [
        { name: 'app-server', status: 'ok' },
        { name: 'nginx', status: 'ok' },
        { name: 'iptables', status: 'warn' },
        { name: 'sshd', status: 'ok' },
      ]
    },
    hints: [
      'iptables -L -n --line-numbers shows all firewall rules',
      'Look for DROP rules on ports 8080 and 8443',
      'The app is listening but traffic is being dropped before it arrives',
      'Remove the offending rules with iptables -D INPUT <rule-number>',
    ],
    steps: [
      { id: 's1', text: 'Verify the app is running but unreachable' },
      { id: 's2', text: 'Check iptables rules for blocking entries' },
      { id: 's3', text: 'Remove the offending firewall rules' },
      { id: 's4', text: 'Verify application is accessible' },
    ],
    tasks: [
      {
        id: 't1',
        step: 's2',
        type: 'multiple-choice',
        question: 'iptables -L shows DROP rules for ports 8080 and 8443. SSH (port 22) has an ACCEPT rule. The app is listening on 8080. What is the fix?',
        options: [
          { text: 'Stop iptables entirely', correct: false },
          { text: 'Delete the DROP rules for ports 8080 and 8443 and add ACCEPT rules', correct: true },
          { text: 'Change the application to use port 22', correct: false },
          { text: 'Restart the networking service', correct: false },
        ],
      },
    ],
    diagnosticCommands: {
      'iptables -L -n --line-numbers': { output: getIptablesRules(), scores: 30, step: 's2' },
      'iptables -L INPUT -n': { output: getIptablesRules(), scores: 25, step: 's2' },
      'curl http://localhost:8080': { output: 'HTTP/1.1 200 OK\n{"status":"healthy"}\n\nApp responds locally! Firewall is blocking external traffic.', scores: 25, step: 's1' },
      'curl http://10.10.0.100:8080': { output: 'curl: (7) Failed to connect to 10.10.0.100 port 8080: Connection timed out', scores: 20, step: 's1' },
      'ss -tlnp | grep 8080': { output: 'LISTEN  0  128  *:8080  *:*  users:(("java",pid=15432,fd=12))\n\nApp IS listening on 8080 — firewall is the problem!', scores: 25, step: 's1' },
      'ss -tlnp | grep 8443': { output: 'LISTEN  0  128  *:8443  *:*  users:(("java",pid=15432,fd=13))\n\nApp IS listening on 8443 — firewall is the problem!', scores: 20, step: 's1' },
    },
    fixCommands: {
      'iptables -D INPUT 3': { message: 'Removed DROP rule for port 8080', step: 's3' },
      'iptables -D INPUT 4': { message: 'Removed DROP rule for port 8443', step: 's3' },
      'iptables -A INPUT -p tcp --dport 8080 -j ACCEPT': { message: 'Added ACCEPT rule for port 8080', step: 's3' },
      'iptables -A INPUT -p tcp --dport 8443 -j ACCEPT': { message: 'Added ACCEPT rule for port 8443', step: 's3' },
      'curl http://10.10.0.100:8080': { message: 'HTTP/1.1 200 OK — Application is now reachable!', step: 's4', resolvesAfterFix: true },
    },
    solution: { command: 'iptables -D INPUT 3', message: 'Firewall rule removed!', step: 's3' },
    logs: [
      { level: 'err', text: 'Jul 14 10:30:00 monitor: ERROR Application health check failed — port 8080 unreachable' },
      { level: 'warn', text: 'Jul 14 10:25:00 syslog: iptables rules updated by user admin' },
      { level: 'info', text: 'Jul 14 10:20:00 app-server: INFO Application listening on ports 8080 and 8443' },
    ],
    networkState: getDefaultNetworkState(),
    tools: ['iptables','curl','ss','netstat'],
  },

  // ════════════════════════════════
  // DOCKER — COMPOSE NETWORK ISSUE
  // ════════════════════════════════
  {
    id: 'docker-compose-network',
    category: 'docker',
    categoryIcon: '🐳',
    title: 'INCIDENT: Docker Compose Services Cannot Communicate',
    difficulty: ['junior','mid','senior'],
    slaSeconds: 270,
    brief: `Docker Compose services are running but the 'web' service cannot connect to the 'api' service. The 'api' container was moved to a different Docker network during debugging and never moved back. Internal DNS resolution between containers is failing.`,
    systemState: {
      cpu: 20, mem: 45, disk: 50, net: 40,
      services: [
        { name: 'docker', status: 'ok' },
        { name: 'web-container', status: 'ok' },
        { name: 'api-container', status: 'warn' },
        { name: 'db-container', status: 'ok' },
      ]
    },
    hints: [
      'docker network ls shows all Docker networks',
      'docker inspect each container to see which network it is on',
      'All Compose services should be on the same default network',
      'docker network connect can reconnect a container to the right network',
    ],
    steps: [
      { id: 's1', text: 'Verify the communication failure' },
      { id: 's2', text: 'Check which networks each container is on' },
      { id: 's3', text: 'Reconnect the api container to the correct network' },
      { id: 's4', text: 'Verify inter-service communication' },
    ],
    tasks: [
      {
        id: 't1',
        step: 's2',
        type: 'multiple-choice',
        question: 'docker inspect shows "api" is on "legacy_network" while "web", "db", and "redis" are on "myapp_default". What is the fix?',
        options: [
          { text: 'Rebuild all containers with docker-compose up --build', correct: false },
          { text: 'Connect the api container to myapp_default and disconnect from legacy_network', correct: true },
          { text: 'Move all containers to legacy_network', correct: false },
          { text: 'Use host networking for all containers', correct: false },
        ],
      },
    ],
    diagnosticCommands: {
      'docker compose ps': { output: getDockerComposePs(), scores: 25, step: 's1' },
      'docker exec myapp-web-1 curl http://api:8080/health': { output: 'curl: (6) Could not resolve host: api\n\nDNS resolution between containers is failing!', scores: 30, step: 's1' },
      'docker network ls': { output: 'NETWORK ID     NAME              DRIVER    SCOPE\na1b2c3d4e5f6   bridge            bridge    local\nf6e5d4c3b2a1   host              host      local\n1234abcd5678   myapp_default     bridge    local\n9876fedc5432   legacy_network    bridge    local', scores: 20, step: 's2' },
      'docker inspect myapp-api-1 --format "{{json .NetworkSettings.Networks}}"': { output: '{"legacy_network":{"IPAddress":"172.20.0.2"}}\n\nWARNING: api is on legacy_network, NOT myapp_default!', scores: 30, step: 's2' },
      'docker inspect myapp-web-1 --format "{{json .NetworkSettings.Networks}}"': { output: '{"myapp_default":{"IPAddress":"172.18.0.3"}}', scores: 15 },
    },
    fixCommands: {
      'docker network connect myapp_default myapp-api-1': { message: 'Connected myapp-api-1 to myapp_default network', step: 's3' },
      'docker network disconnect legacy_network myapp-api-1': { message: 'Disconnected myapp-api-1 from legacy_network', step: 's3' },
      'docker exec myapp-web-1 curl http://api:8080/health': { message: 'HTTP/1.1 200 OK\n{"status":"healthy"}\n\nInter-service communication restored!', step: 's4', resolvesAfterFix: true },
    },
    solution: { command: 'docker network connect myapp_default myapp-api-1', message: 'Network fixed!', step: 's3' },
    logs: [
      { level: 'err', text: 'Jul 14 10:00:00 web-container: ERROR Cannot connect to api:8080 — Name or service not known' },
      { level: 'warn', text: 'Jul 14 09:55:00 docker: WARNING Container myapp-api-1 network changed to legacy_network' },
      { level: 'info', text: 'Jul 14 09:00:00 docker-compose: INFO All services started' },
    ],
    networkState: getDefaultNetworkState(),
    tools: ['docker','docker-compose','curl'],
  },

  // ════════════════════════════════
  // KUBERNETES — SERVICE NO ENDPOINTS
  // ════════════════════════════════
  {
    id: 'k8s-service-no-endpoints',
    category: 'kubernetes',
    categoryIcon: '☸️',
    title: 'INCIDENT: Service Has No Endpoints — Selector Mismatch',
    difficulty: ['mid','senior','oncall'],
    slaSeconds: 270,
    brief: `The inference-svc Kubernetes service returns "connection refused" for all requests. The pods are running and healthy, but the service has no endpoints. The service selector does not match the pod labels. Users cannot access the inference API.`,
    systemState: {
      cpu: 30, mem: 50, disk: 45, net: 50,
      services: [
        { name: 'kube-apiserver', status: 'ok' },
        { name: 'inference-svc', status: 'err' },
        { name: 'inference-pods', status: 'ok' },
        { name: 'coredns', status: 'ok' },
      ]
    },
    hints: [
      'kubectl get endpoints shows which pods back a service',
      'Compare service selector labels with pod labels',
      'kubectl describe svc shows the selector',
      'kubectl get pods --show-labels shows actual pod labels',
    ],
    steps: [
      { id: 's1', text: 'Verify the service has no endpoints' },
      { id: 's2', text: 'Compare service selector with pod labels' },
      { id: 's3', text: 'Fix the label mismatch' },
      { id: 's4', text: 'Verify service has endpoints and works' },
    ],
    tasks: [
      {
        id: 't1',
        step: 's2',
        type: 'multiple-choice',
        question: 'The service selector is "app=inference-api" but pods have the label "app=inference". What is the best fix?',
        options: [
          { text: 'Delete and recreate the pods with the correct label', correct: false },
          { text: 'Patch the service selector to match the existing pod labels', correct: true },
          { text: 'Add a new deployment with the label the service expects', correct: false },
          { text: 'Remove the selector from the service', correct: false },
        ],
      },
    ],
    diagnosticCommands: {
      'kubectl get svc inference-svc -n production': { output: getK8sServiceEndpoints(), scores: 30, step: 's1' },
      'kubectl get endpoints inference-svc -n production': { output: 'NAME            ENDPOINTS   AGE\ninference-svc   <none>      30d\n\nWARNING: Service has NO endpoints!', scores: 30, step: 's1' },
      'kubectl describe svc inference-svc -n production': { output: 'Name:         inference-svc\nSelector:     app=inference-api\nEndpoints:    <none>\n\nSelector "app=inference-api" matches 0 pods!', scores: 25, step: 's2' },
      'kubectl get pods -n production --show-labels': { output: 'NAME                          READY  STATUS   LABELS\ninference-7d5f8b-xk9qp        1/1    Running  app=inference,version=v2\ninference-7d5f8b-p2l8q        1/1    Running  app=inference,version=v2\ninference-7d5f8b-m4n7r        1/1    Running  app=inference,version=v2\n\nPod labels are "app=inference" NOT "app=inference-api"!', scores: 25, step: 's2' },
      'kubectl get pods -n production -l app=inference-api': { output: 'No resources found in production namespace.\n\nNo pods match the service selector!', scores: 20, step: 's2' },
      'kubectl get pods -n production -l app=inference': { output: 'NAME                       READY  STATUS   AGE\ninference-7d5f8b-xk9qp     1/1    Running  4d\ninference-7d5f8b-p2l8q     1/1    Running  4d\ninference-7d5f8b-m4n7r     1/1    Running  4d\n\n3 pods match "app=inference"!', scores: 20 },
    },
    fixCommands: {
      'kubectl patch svc inference-svc -n production -p \'{"spec":{"selector":{"app":"inference"}}}\'': { message: 'Service selector updated to app=inference\nEndpoints: 10.244.1.5:8080, 10.244.2.3:8080, 10.244.1.6:8080', step: 's3' },
      'kubectl get endpoints inference-svc -n production': { message: 'NAME            ENDPOINTS                                       AGE\ninference-svc   10.244.1.5:8080,10.244.2.3:8080,10.244.1.6:8080  30d\n\n3 endpoints now active!', step: 's4', resolvesAfterFix: true },
    },
    solution: { command: 'kubectl patch svc inference-svc -n production -p \'{"spec":{"selector":{"app":"inference"}}}\'', message: 'Selector fixed!', step: 's3' },
    logs: [
      { level: 'err', text: 'Jul 14 09:30:00 kube-proxy: WARNING Service inference-svc has no endpoints' },
      { level: 'warn', text: 'Jul 14 09:25:00 ingress: ERROR upstream connect error: connection refused (inference-svc:8080)' },
      { level: 'info', text: 'Jul 14 09:00:00 kubelet: INFO Pod inference-7d5f8b-xk9qp is Running and Ready' },
    ],
    networkState: getK8sNetworkState(),
    tools: ['kubectl'],
  },

  // ════════════════════════════════
  // CI/CD — PIPELINE TIMEOUT
  // ════════════════════════════════
  {
    id: 'cicd-pipeline-timeout',
    category: 'cicd',
    categoryIcon: '⚙️',
    title: 'BLOCKED: CI Pipeline Build Stage Timing Out',
    difficulty: ['junior','mid','senior'],
    slaSeconds: 270,
    brief: `The CI pipeline is timing out at the build stage after 15 minutes. The same build previously completed in 4 minutes on a different runner. The pipeline was moved to a shared runner with fewer resources and no build cache. Diagnose and fix.`,
    systemState: {
      cpu: 10, mem: 30, disk: 40, net: 50,
      services: [
        { name: 'ci-runner', status: 'warn' },
        { name: 'git-remote', status: 'ok' },
        { name: 'artifact-store', status: 'ok' },
        { name: 'deploy-target', status: 'ok' },
      ]
    },
    hints: [
      'Compare the runner specs between successful and failing runs',
      'Build cache can dramatically reduce build times',
      'The pipeline YAML may need a cache configuration added',
      'Consider increasing the timeout or using a larger runner',
    ],
    steps: [
      { id: 's1', text: 'Examine the pipeline failure logs' },
      { id: 's2', text: 'Compare runner resources and cache config' },
      { id: 's3', text: 'Fix the pipeline configuration' },
      { id: 's4', text: 'Re-run the pipeline and verify' },
    ],
    tasks: [
      {
        id: 't1',
        step: 's2',
        type: 'multiple-choice',
        question: 'The build succeeds in 4min on dedicated-runner-large (8 vCPU, 16GB, cache enabled) but times out at 15min on shared-runner-small (2 vCPU, 4GB, no cache). What is the best fix?',
        options: [
          { text: 'Increase the timeout to 60 minutes', correct: false },
          { text: 'Add build cache configuration and use a runner with adequate resources', correct: true },
          { text: 'Remove all tests to speed up the build', correct: false },
          { text: 'Split the build into 10 parallel jobs', correct: false },
        ],
      },
    ],
    diagnosticCommands: {
      'cat .gitlab-ci.yml': { output: 'stages:\n  - checkout\n  - install-deps\n  - build\n  - test\n  - deploy\n\nbuild:\n  stage: build\n  script:\n    - cargo build --release\n  timeout: 15m\n  tags:\n    - shared-runner-small\n  # NOTE: No cache configuration!\n  # Previous config used: tags: [dedicated-runner-large]', scores: 30, step: 's1' },
      'cat pipeline-log.txt': { output: getCICDTimeoutLog(), scores: 25, step: 's1' },
      'gh run view 1847': { output: getCICDTimeoutLog(), scores: 25, step: 's1' },
      'gh run view 1840': { output: '[2026-07-13T10:00:00Z] Pipeline #1840 (dedicated-runner-large)\nStage: build .............. OK (3m 52s)\nStage: test ............... OK (1m 12s)\nPipeline #1840 PASSED (5m 04s total)\n\nRunner: dedicated-runner-large (8 vCPU, 16GB, cache: HIT)', scores: 25, step: 's2' },
    },
    fixCommands: {
      'vim .gitlab-ci.yml': { message: 'Added cache configuration and updated runner tag to dedicated-runner-large', step: 's3' },
      'git push': { message: 'Pipeline #1848 triggered on dedicated-runner-large with cache...', step: 's4', resolvesAfterFix: true },
    },
    solution: { command: 'git push', message: 'Pipeline passing!', step: 's4' },
    logs: [
      { level: 'err', text: '2026-07-14T08:15:51Z Pipeline #1847: Build stage exceeded timeout of 15 minutes' },
      { level: 'warn', text: '2026-07-14T08:00:50Z Pipeline #1847: Running on shared-runner-small (2 vCPU, 4GB, no cache)' },
      { level: 'info', text: '2026-07-13T10:05:00Z Pipeline #1840: PASSED in 5m 04s on dedicated-runner-large' },
    ],
    networkState: getDefaultNetworkState(),
    tools: ['cat','git','gh','vim'],
  },

  // ════════════════════════════════
  // CLOUD — S3 PERMISSIONS
  // ════════════════════════════════
  {
    id: 'cloud-s3-permissions',
    category: 'cloud',
    categoryIcon: '☁️',
    title: 'INCIDENT: S3 Bucket Access Denied After Policy Change',
    difficulty: ['mid','senior','oncall'],
    slaSeconds: 280,
    brief: `The application can no longer read from the S3 bucket "prod-data-bucket". An admin modified the bucket policy 2 hours ago during a security audit and accidentally removed read access for the app role. Reports are failing to generate.`,
    systemState: {
      cpu: 15, mem: 35, disk: 40, net: 50,
      services: [
        { name: 'app-server', status: 'warn' },
        { name: 's3-bucket', status: 'err' },
        { name: 'report-generator', status: 'err' },
        { name: 'aws-iam', status: 'ok' },
      ]
    },
    hints: [
      'Check the S3 bucket policy for the app role permissions',
      'Use aws s3api get-bucket-policy to see the current policy',
      'The IAM role arn:aws:iam::123456789012:role/app-role needs s3:GetObject',
      'aws cloudtrail lookup-events shows who changed the policy',
    ],
    steps: [
      { id: 's1', text: 'Verify the access denied error' },
      { id: 's2', text: 'Check the current bucket policy' },
      { id: 's3', text: 'Fix the bucket policy to restore access' },
      { id: 's4', text: 'Verify access is restored' },
    ],
    tasks: [
      {
        id: 't1',
        step: 's2',
        type: 'multiple-choice',
        question: 'aws s3api get-bucket-policy shows the app-role was removed from the Allow statement during a security audit. What is the correct fix?',
        options: [
          { text: 'Make the bucket public so everyone can access it', correct: false },
          { text: 'Add the app-role back to the bucket policy with least-privilege s3:GetObject permission', correct: true },
          { text: 'Attach AdministratorAccess policy to the app-role', correct: false },
          { text: 'Disable the bucket policy entirely', correct: false },
        ],
      },
    ],
    diagnosticCommands: {
      'aws s3 ls s3://prod-data-bucket/reports/': { output: getS3AccessDenied(), scores: 30, step: 's1' },
      'aws s3 cp s3://prod-data-bucket/reports/latest.csv .': { output: getS3AccessDenied(), scores: 25, step: 's1' },
      'aws s3api get-bucket-policy --bucket prod-data-bucket': { output: '{\n  "Version": "2012-10-17",\n  "Statement": [\n    {\n      "Effect": "Deny",\n      "Principal": "*",\n      "Action": "s3:*",\n      "Resource": "arn:aws:s3:::prod-data-bucket/*",\n      "Condition": {\n        "StringNotEquals": {\n          "aws:PrincipalArn": "arn:aws:iam::123456789012:role/admin-role"\n        }\n      }\n    }\n  ]\n}\n\nWARNING: Only admin-role has access! app-role was removed!', scores: 30, step: 's2' },
      'aws cloudtrail lookup-events --lookup-attributes AttributeKey=ResourceName,AttributeValue=prod-data-bucket': { output: '{\n  "Events": [{\n    "EventTime": "2026-07-14T06:00:00Z",\n    "Username": "admin@company.com",\n    "EventName": "PutBucketPolicy",\n    "Resources": [{"ResourceName": "prod-data-bucket"}]\n  }]\n}\n\nPolicy was changed by admin@company.com 2 hours ago', scores: 25, step: 's2' },
      'aws sts get-caller-identity': { output: '{\n  "Account": "123456789012",\n  "Arn": "arn:aws:iam::123456789012:role/app-role"\n}', scores: 15 },
    },
    fixCommands: {
      'aws s3api put-bucket-policy --bucket prod-data-bucket --policy file://fixed-policy.json': { message: 'Bucket policy updated! app-role now has s3:GetObject access to prod-data-bucket/reports/*', step: 's3' },
      'aws s3 ls s3://prod-data-bucket/reports/': { message: '2026-07-14 06:00:00    1234567 latest.csv\n2026-07-13 06:00:00    1234567 report-20260713.csv\n\nAccess restored!', step: 's4', resolvesAfterFix: true },
    },
    solution: { command: 'aws s3api put-bucket-policy --bucket prod-data-bucket --policy file://fixed-policy.json', message: 'S3 access restored!', step: 's3' },
    logs: [
      { level: 'err', text: '2026-07-14T08:00:00Z report-generator: ERROR AccessDenied when reading s3://prod-data-bucket/reports/latest.csv' },
      { level: 'err', text: '2026-07-14T08:00:01Z app-server: ERROR Report generation failed — S3 access denied' },
      { level: 'warn', text: '2026-07-14T06:00:00Z cloudtrail: INFO Bucket policy modified by admin@company.com' },
      { level: 'info', text: '2026-07-14T05:00:00Z report-generator: INFO Report generated successfully (before policy change)' },
    ],
    networkState: getDefaultNetworkState(),
    tools: ['aws','curl'],
  },

];

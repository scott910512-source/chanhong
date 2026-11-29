# 우리집 거실 3D (Three.js)

사진을 보고 만든 거실·주방 3D 장면입니다. 치수는 사진으로 추정한 값입니다.

## 내 컴퓨터(그래픽카드)로 실시간으로 보기

Node.js가 설치되어 있어야 합니다.

```
cd living-room
npm install
npm start
```

브라우저에서 열기:

- `http://localhost:8080/index.html?live` — 카메라가 자동으로 집을 둘러봅니다. 마우스로 끌면 직접 둘러볼 수 있습니다.
- `http://localhost:8080/index.html?live&free` — 처음부터 직접 둘러보기.

브라우저가 PC의 그래픽카드를 사용하므로 실시간으로 부드럽게 움직입니다.

## 치수 고치기

`index.html` 위쪽의 `X0, X1, ZW, ZK, H` 값이 방 크기(미터)입니다. 가구는 각 `// ----------` 구역에서 위치를 바꿀 수 있습니다.

## 출처

HDRI·재질: Poly Haven (CC0)

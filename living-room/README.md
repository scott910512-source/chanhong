# 우리집 거실 3D 투어 (Three.js)

사진을 보고 만든 거실·주방 3D 장면과 15초 짐벌 투어 카메라입니다. 치수는 사진으로 추정한 값입니다.

## 내 컴퓨터(그래픽카드)로 실시간으로 보기

Node.js가 필요합니다.

```
cd living-room
npm install
npm start
```

- `http://localhost:8080/index.html?live` — 15초 투어가 자동으로 반복 재생됩니다. 마우스로 끌면 직접 둘러봅니다.
- `http://localhost:8080/index.html?live&free` — 처음부터 직접 둘러보기.

## 내 그래픽카드로 영상 렌더링하기 (1920x1080, 30fps, 450프레임)

ffmpeg가 필요합니다.

```
npx playwright install chromium
npm run stills    # 0 / 5.5 / 7.5 / 9.5 / 12 / 15초 스틸을 stills 폴더에 저장
npm run render    # frames 폴더에 450장 저장
npm run encode    # ../living_room_tour_photoreal_v2.mp4 로 인코딩
```

`--gpu`를 빼면(`node render.js video 0 450`) 그래픽카드 없이 소프트웨어 렌더러로 계산합니다.

## 구성

- `index.html` — 씬 전체(치수, 가구, 재질, 조명, 카메라 동선). 위쪽의 `X0, X1, ZW, ZK, H`가 방 크기(m), `KEYS`가 카메라 키프레임입니다.
- 주소 뒤 옵션: `day`(창 자연광 세기), `env`(실내 반사광), `exp`(노출), `cur`(커튼 밝기), `mm`(렌즈 초점거리), `mb=0`(모션블러 끄기)
- 조명: 창 면적에 나눠 놓은 그림자 조명 6개가 커튼 뒤 자연광 역할을 하고, 실내 반사광은 씬을 직접 찍은 프로브 2개(거실/주방)로 계산합니다.
- 바닥: 무광 흰색 층간소음 매트(1 m 패널). TV 유리와 TV 벽 타일은 평면 반사를 씁니다.

## 출처

재질 텍스처: Poly Haven (CC0)

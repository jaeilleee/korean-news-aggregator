# 🇰🇷 국내 뉴스 모아보기

매일 자동으로 국내 주요 신문사들의 뉴스를 수집하여 한곳에서 볼 수 있는 웹 애플리케이션입니다.

## ✨ 주요 기능

- 📰 **다양한 신문사 뉴스 수집**: 연합뉴스, 조선일보, 동아일보, 한겨레, SBS뉴스 등
- 🔄 **자동 업데이트**: 2시간마다 자동으로 최신 뉴스 갱신
- 📊 **상세한 뉴스 브리핑**: 카테고리별 분석 및 통계
- 👁️ **조회수 기반 정렬**: 인기도 순 또는 최신순 정렬 가능
- 🎨 **깔끔한 UI**: 반응형 웹 디자인으로 모든 기기에서 최적화

## 🚀 시작하기

### 필요 사항
- Node.js (v14 이상)
- npm

### 설치 및 실행

1. 저장소 클론
```bash
git clone https://github.com/jaeilleee/korean-news-aggregator.git
cd korean-news-aggregator
```

2. 의존성 설치
```bash
npm install
```

3. 서버 실행
```bash
npm start
```

4. 브라우저에서 접속
```
http://localhost:3000
```

## 📱 사용법

- **새로고침 버튼**: 수동으로 뉴스 업데이트
- **정렬 옵션**: 최신순 또는 조회수순 선택
- **뉴스 브리핑**: 상단에서 오늘의 주요 이슈 확인
- **기사 링크**: 각 뉴스 카드에서 "전문 보기"로 원문 접속

## 🛠 기술 스택

- **Backend**: Node.js, Express.js
- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)
- **RSS 파싱**: xml2js
- **인코딩 처리**: iconv-lite, jschardet
- **스케줄링**: node-cron

## 📦 의존성

- express: 웹 서버 프레임워크
- axios: HTTP 클라이언트
- xml2js: XML 파싱
- node-cron: 스케줄링
- iconv-lite: 문자 인코딩 변환
- jschardet: 자동 인코딩 감지
- cors: CORS 처리

## 🔧 설정

### RSS 피드 추가/수정
`server.js` 파일의 `RSS_FEEDS` 객체에서 신문사와 RSS URL을 수정할 수 있습니다:

```javascript
const RSS_FEEDS = {
    '신문사명': 'RSS_URL',
    // ...
};
```

### 업데이트 주기 변경
`server.js`의 cron 스케줄 설정을 수정하여 업데이트 주기를 변경할 수 있습니다:

```javascript
// 현재: 2시간마다 (0 */2 * * *)
cron.schedule('0 */2 * * *', () => {
    updateNews();
});
```

## 📄 라이센스

ISC License

## 👨‍💻 개발자

**jaeilleee**
- Email: jaycorea04@gmail.com
- GitHub: [@jaeilleee](https://github.com/jaeilleee)

## 🤝 기여하기

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

⭐ 이 프로젝트가 유용하다면 Star를 눌러주세요!
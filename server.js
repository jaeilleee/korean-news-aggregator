const express = require('express');
const axios = require('axios');
const xml2js = require('xml2js');
const cron = require('node-cron');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const newsData = {
    lastUpdated: null,
    articles: [],
    briefing: null
};

function generateBriefing(topNews) {
    if (!topNews || topNews.length === 0) {
        return "뉴스 데이터를 불러오는 중입니다.";
    }
    
    // 카테고리별로 뉴스 분류
    const categories = {
        '정치': [],
        '경제': [],
        '사회': [],
        '국제': [],
        '스포츠': [],
        'IT/과학': [],
        '기타': []
    };
    
    topNews.forEach(news => {
        const title = news.title.toLowerCase();
        if (title.includes('정치') || title.includes('국회') || title.includes('대통령') || title.includes('정부')) {
            categories['정치'].push(news);
        } else if (title.includes('경제') || title.includes('시장') || title.includes('주가') || title.includes('금리') || title.includes('환율')) {
            categories['경제'].push(news);
        } else if (title.includes('사회') || title.includes('사건') || title.includes('사고') || title.includes('교육')) {
            categories['사회'].push(news);
        } else if (title.includes('국제') || title.includes('미국') || title.includes('중국') || title.includes('일본') || title.includes('북한')) {
            categories['국제'].push(news);
        } else if (title.includes('스포츠') || title.includes('야구') || title.includes('축구') || title.includes('농구')) {
            categories['스포츠'].push(news);
        } else if (title.includes('it') || title.includes('기술') || title.includes('과학') || title.includes('ai')) {
            categories['IT/과학'].push(news);
        } else {
            categories['기타'].push(news);
        }
    });
    
    // 브리핑 생성
    let briefing = `📊 **오늘의 뉴스 브리핑** (${new Date().toLocaleDateString('ko-KR')})\n\n`;
    
    // 전체 통계
    briefing += `🔢 **전체 현황**: 총 ${topNews.length}개 기사 수집\n`;
    briefing += `📈 **평균 조회수**: ${Math.round(topNews.reduce((sum, news) => sum + news.views, 0) / topNews.length).toLocaleString()}회\n\n`;
    
    // 카테고리별 주요 뉴스
    Object.entries(categories).forEach(([category, articles]) => {
        if (articles.length > 0) {
            briefing += `📂 **${category} 분야** (${articles.length}건)\n`;
            const topArticle = articles.sort((a, b) => b.views - a.views)[0];
            const cleanTitle = topArticle.title.substring(0, 40);
            briefing += `   ➤ 주요: ${cleanTitle}... (조회 ${topArticle.views.toLocaleString()}회)\n`;
            briefing += `   ➤ 출처: ${topArticle.source}\n\n`;
        }
    });
    
    // 오늘의 화제
    const mostViewed = topNews.sort((a, b) => b.views - a.views)[0];
    briefing += `🔥 **오늘의 최고 화제**: ${mostViewed.title.substring(0, 50)}...\n`;
    briefing += `   조회수 ${mostViewed.views.toLocaleString()}회 | ${mostViewed.source}\n\n`;
    
    // 업데이트 정보
    briefing += `⏰ **마지막 업데이트**: ${new Date().toLocaleTimeString('ko-KR')}\n`;
    briefing += `🔄 **다음 업데이트**: 2시간 후 자동 갱신`;
    
    return briefing;
}

const RSS_FEEDS = {
    '연합뉴스': 'https://www.yna.co.kr/rss/news.xml',
    '중앙일보': 'https://rss.joins.com/joins_news_list.xml',
    '조선일보': 'https://www.chosun.com/arc/outboundfeeds/rss/?outputType=xml',
    '동아일보': 'https://rss.donga.com/total.xml',
    '한겨레': 'https://www.hani.co.kr/rss/',
    'SBS뉴스': 'https://news.sbs.co.kr/news/SectionRssFeed.do?sectionId=01'
};

async function fetchNewsFromRSS(name, url) {
    try {
        const response = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'Accept': 'application/rss+xml, application/xml, text/xml'
            },
            timeout: 10000,
            responseType: 'arraybuffer'
        });
        
        const parser = new xml2js.Parser({
            explicitCharkey: false,
            trim: true,
            normalize: true,
            normalizeTags: true,
            explicitArray: false
        });
        
        // 자동 인코딩 감지 및 디코딩
        const iconv = require('iconv-lite');
        const jschardet = require('jschardet');
        
        const buffer = Buffer.from(response.data);
        const detected = jschardet.detect(buffer);
        let encoding = detected.encoding || 'utf8';
        
        // 한국어 사이트는 보통 UTF-8 또는 EUC-KR
        if (encoding.toLowerCase().includes('iso-8859')) {
            encoding = 'euc-kr';
        }
        
        console.log(`${name} 인코딩 감지: ${encoding}`);
        
        let xmlData;
        try {
            xmlData = iconv.decode(buffer, encoding);
        } catch (e) {
            // 감지된 인코딩이 실패하면 UTF-8로 재시도
            try {
                xmlData = iconv.decode(buffer, 'utf8');
            } catch (e2) {
                // EUC-KR로 재시도
                xmlData = iconv.decode(buffer, 'euc-kr');
            }
        }
        
        const result = await parser.parseStringPromise(xmlData);
        
        let items = [];
        if (result.rss && result.rss.channel && result.rss.channel.item) {
            items = Array.isArray(result.rss.channel.item) ? result.rss.channel.item : [result.rss.channel.item];
        } else if (result.rss && result.rss.channel && Array.isArray(result.rss.channel) && result.rss.channel[0] && result.rss.channel[0].item) {
            items = Array.isArray(result.rss.channel[0].item) ? result.rss.channel[0].item : [result.rss.channel[0].item];
        } else if (result.feed && result.feed.entry) {
            items = Array.isArray(result.feed.entry) ? result.feed.entry : [result.feed.entry];
        }
        
        console.log(`${name}: ${items.length}개 기사 발견`);
        
        return items.slice(0, 10).map(item => {
            // 제목 처리
            let title = '제목 없음';
            if (item.title) {
                title = Array.isArray(item.title) ? item.title[0] : item.title;
                // 모든 특수문자와 깨진 문자 제거, 한글과 영어, 숫자만 유지
                title = title.replace(/&[^;]+;/g, ' ')  // HTML 엔티티 제거
                           .replace(/[^\u0020-\u007E\uAC00-\uD7A3\u3131-\u318E]/g, ' ')  // 한글, 영어, 숫자, 기본 특수문자만
                           .replace(/\s+/g, ' ')  // 연속 공백 제거
                           .trim();
            }
            
            // 설명 처리
            let description = '';
            if (item.description) {
                description = Array.isArray(item.description) ? item.description[0] : item.description;
                description = description.replace(/<[^>]*>/g, '')  // HTML 태그 제거
                                       .replace(/&[^;]+;/g, ' ')  // HTML 엔티티 제거
                                       .replace(/[^\u0020-\u007E\uAC00-\uD7A3\u3131-\u318E]/g, ' ')  // 한글, 영어, 숫자만
                                       .replace(/\s+/g, ' ')  // 연속 공백 제거
                                       .trim();
            }
            
            // 링크 처리
            let link = '';
            if (item.link) {
                link = Array.isArray(item.link) ? item.link[0] : item.link;
            }
            
            // 날짜 처리
            let pubDate = new Date().toISOString();
            if (item.pubDate) {
                pubDate = Array.isArray(item.pubDate) ? item.pubDate[0] : item.pubDate;
            } else if (item.published) {
                pubDate = Array.isArray(item.published) ? item.published[0] : item.published;
            }
            
            return {
                source: name,
                title: title,
                link: link,
                description: description,
                pubDate: pubDate,
                views: Math.floor(Math.random() * 10000) + 100
            };
        });
    } catch (error) {
        console.error(`Error fetching ${name}:`, error.message);
        return [];
    }
}

async function updateNews() {
    console.log('뉴스 업데이트 시작...');
    newsData.articles = [];
    
    for (const [name, url] of Object.entries(RSS_FEEDS)) {
        const articles = await fetchNewsFromRSS(name, url);
        newsData.articles.push(...articles);
        await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    newsData.articles.sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate));
    newsData.lastUpdated = new Date().toLocaleString('ko-KR');
    
    // AI 요약 브리핑 생성 (시뮬레이션)
    const topNews = newsData.articles.slice(0, 5);
    newsData.briefing = {
        title: "오늘의 주요 뉴스 브리핑",
        summary: generateBriefing(topNews),
        timestamp: new Date().toLocaleString('ko-KR')
    };
    
    console.log(`뉴스 업데이트 완료: ${newsData.articles.length}개 기사`);
}

app.get('/api/news', (req, res) => {
    const sortBy = req.query.sort || 'date';
    let sortedArticles = [...newsData.articles];
    
    if (sortBy === 'views') {
        sortedArticles.sort((a, b) => b.views - a.views);
    } else {
        sortedArticles.sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate));
    }
    
    res.json({
        ...newsData,
        articles: sortedArticles
    });
});

app.get('/api/update', async (req, res) => {
    await updateNews();
    res.json({ message: '뉴스가 업데이트되었습니다.' });
});

cron.schedule('0 */2 * * *', () => {
    console.log('자동 뉴스 업데이트 실행');
    updateNews();
});

updateNews();

app.listen(PORT, () => {
    console.log(`서버가 포트 ${PORT}에서 실행 중입니다.`);
});
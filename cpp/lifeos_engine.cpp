#include <algorithm>
#include <cctype>
#include <cmath>
#include <iostream>
#include <map>
#include <set>
#include <sstream>
#include <string>
#include <vector>

using namespace std;

string lower(string value) {
    transform(value.begin(), value.end(), value.begin(), [](unsigned char c) { return char(tolower(c)); });
    return value;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    stringstream buffer;
    buffer << cin.rdbuf();
    const string input = buffer.str();
    const set<string> positive = {"happy", "joy", "grateful", "calm", "love", "peaceful", "excited", "proud", "hope", "hopeful", "good", "great", "wonderful", "relaxed", "content", "inspired", "better", "beautiful", "kind", "energized"};
    const set<string> negative = {"sad", "angry", "anxious", "stress", "stressed", "tired", "afraid", "worried", "lonely", "overwhelmed", "bad", "awful", "pain", "hurt", "fear", "exhausted", "heavy", "upset", "frustrated", "hopeless"};
    const set<string> stopWords = {"the", "and", "that", "with", "this", "from", "have", "were", "was", "for", "but", "not", "you", "your", "are", "just", "about", "into", "then", "than", "they", "them", "there", "what", "when", "where", "which", "would", "could", "should", "because", "been", "being", "had", "has", "did", "does", "its", "our", "out", "too", "very", "can", "will", "all", "one", "day", "today", "feel", "felt", "feeling"};

    vector<string> words;
    map<string, int> frequency;
    int positiveHits = 0;
    int negativeHits = 0;
    string current;

    auto consume = [&](string token) {
        token = lower(token);
        if (token.empty()) return;
        words.push_back(token);
        if (positive.count(token)) positiveHits++;
        if (negative.count(token)) negativeHits++;
        if (token.size() > 3 && !stopWords.count(token)) frequency[token]++;
    };

    for (unsigned char c : input) {
        if (isalpha(c) || c == '\'' || c == '-') {
            current += char(c);
        } else if (!current.empty()) {
            consume(current);
            current.clear();
        }
    }
    if (!current.empty()) consume(current);

    int sentences = 0;
    for (char c : input) if (c == '.' || c == '!' || c == '?') sentences++;
    if (sentences == 0 && !words.empty()) sentences = 1;

    vector<pair<string, int>> ranked(frequency.begin(), frequency.end());
    sort(ranked.begin(), ranked.end(), [](const auto &a, const auto &b) {
        if (a.second != b.second) return a.second > b.second;
        return a.first < b.first;
    });

    const int totalEmotionalWords = positiveHits + negativeHits;
    const double score = totalEmotionalWords == 0 ? 0.0 : double(positiveHits - negativeHits) / totalEmotionalWords;
    string sentiment = "reflective";
    if (score > 0.2) sentiment = "positive";
    else if (score < -0.2) sentiment = "tender";
    const int readingMinutes = max(1, int(ceil(words.size() / 220.0)));

    cout << "{\"engine\":\"C++17\",\"wordCount\":" << words.size()
         << ",\"characterCount\":" << input.size()
         << ",\"sentenceCount\":" << sentences
         << ",\"readingMinutes\":" << readingMinutes
         << ",\"sentiment\":\"" << sentiment << "\""
         << ",\"sentimentScore\":" << round(score * 100) / 100
         << ",\"positiveSignals\":" << positiveHits
         << ",\"reflectiveSignals\":" << negativeHits
         << ",\"keywords\":[";
    const int limit = min(6, int(ranked.size()));
    for (int i = 0; i < limit; i++) {
        if (i) cout << ",";
        cout << "\"" << ranked[i].first << "\"";
    }
    cout << "]}" << endl;
    return 0;
}
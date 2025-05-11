#include <iostream>
#include <string>
#include <stdexcept>
#include <regex>

/* Превращает regex в обычную строку */
std::string regex_escape(const std::string& str) {
	std::string result;
	for (char c : str) {
		if (c == '\\' || c == '|' || c == '(' || c == ')' || c == '[' || c == ']' || c == '{' || c == '}' || c == '*' || c == '+' || c == '?' || c == '^' || c == '$' || c == '.' || c == '|') {
			result += '\\';
		}
		result += c;
	}
	return result;
}

/* Удаляет все символы [chr] из строки [str] */
void RemoveSymbols(std::string& str, const char chr){
	str.erase(std::remove(str.begin(), str.end(), chr), str.end());
}

/* Анализировать кусок кода */
bool AnalyzeObject(std::string& content) {
	
	std::regex R_Assembler("\\|(.*?)\\|");
	std::smatch M_Assembler;

	if (std::regex_search(content, M_Assembler, R_Assembler)) {
		std::string Result = M_Assembler[1].str();
		content = std::regex_replace(content, std::regex("\\|" + regex_escape(Result) + "\\|"), "", std::regex_constants::format_first_only);
		std::cout << Result << std::endl;
		return true;
	}

	return false;
}

/* Анализирует Woowav код [content] */
std::string Analyze(std::string content) {
	try {
		RemoveSymbols(content, '\n');
		RemoveSymbols(content, '\t');

		bool HasCode = true;
		while (HasCode) {
			HasCode = AnalyzeObject(content);
		}

		std::string Result = content;

		return Result;
	}
	catch (const std::exception& e) {
		std::cerr << "Error when analyze: " << e.what() << std::endl;
		return "ERROR";
	}
}
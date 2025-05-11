#include <iostream>
#include <fstream>
#include <string>
#include <stdexcept>
#include "ScriptElement.h"
#include "Analyze.h"

/* Чтение из файла по пути [filename] */
std::string read(const std::string& filename) {
    std::ifstream file(filename);
    if (!file.is_open()) { throw std::runtime_error("Failed to open file when read [" + filename + "]!"); }
    std::string content((std::istreambuf_iterator<char>(file)), std::istreambuf_iterator<char>());
    file.close();
    return content;
}

/* Запись файла по пути [filename] содержимым [content] */
void write(const std::string& filename, const std::string& content){
    std::ofstream file(filename);
    if (!file.is_open()) { throw std::runtime_error("Failed to open file when write [" + filename + "]!"); }
    file << content;
    file.close();
}

int main(int argc, char* argv[]) {
    // Проверка, все ли аргументы присутствуют
    if (argc != 3) {
        std::cerr << "Usage: woowava-analyzer <input.wwv> <output.wwva>" << std::endl;
        return 1;
    }

    try {
        // Название входного файла
        std::string InputName = argv[1];
        // Называние выходного файла
        std::string OutputName = argv[2];

        // Содержимое входного файла
        std::string InputContent = read(InputName);
        std::cout << "Inputed script =>" << std::endl;
        std::cout << "------------------------------" << std::endl;
        std::cout << InputContent << std::endl;
        std::cout << "------------------------------" << std::endl;

        //ScriptElement TestElement(ScriptElementType::ClearAssembler);

        // Анализ скрипта
        std::string Result = Analyze(InputContent);
        std::cout << "Result after analyze =>" << std::endl;
        std::cout << "------------------------------" << std::endl;
        std::cout << Result << std::endl;
        std::cout << "------------------------------" << std::endl;

        /* Запись результата */
        write(OutputName, Result);

        std::cout << "Woowava-Analyzer Finished!" << std::endl;
        return 0;
    }
    catch (const std::exception& e) {
        std::cerr << "Error: " << e.what() << std::endl;
        return 1;
    }
}
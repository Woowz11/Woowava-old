#include <iostream>

int main(int argc, char* argv[]) {
    if (argc != 3) {
        std::cerr << "Usage: woowava-to-nasm <input.wwv> <output.asm>" << std::endl;
        return 1;
    }
}
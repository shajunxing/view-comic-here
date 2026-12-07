/*
Copyright 2024-2026 ShaJunXing <shajunxing@hotmail.com>

This program is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version.

This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU General Public License for more details.

You should have received a copy of the GNU General Public License along with this program. If not, see <https://www.gnu.org/licenses/>.
*/

import("stdio", "stdlib", "os");

let fp = fopen(joinpath(splitpath(argv[0])[0], "vch-template.txt"), "r");
let template = fread(fp);
fclose(fp);
let index_file_name = "vch.html";
let up_link = sprintf("<a href=\"../%s\">🡡</a>", index_file_name);

// function last_directory(path) {
//     print(path);
//     let dirs = path::split(pathsep);
//     let len = dirs::length();
//     return dirs[len - 1] != "" ? dirs[len - 1] : dirs[len - 2];
// }

// returns first image as cover
function process_dir(dir, prev, next) {
    // print(dir);
    let sub_dirs = [];
    let img_files = [];
    let misc_files = [];
    let max_time = 0;
    try {
        listdir(dir, function(filename, isdir) {
            let st = joinpath(dir, filename)::stat();
            if (st.ctime > max_time) max_time = st.ctime;
            if (st.mtime > max_time) max_time = st.mtime;
            if (isdir) {
                sub_dirs::push(filename);
            } else if (filename::tolower()::endswith(".jpg", ".jpeg", ".jpe", ".jfif", ".png", ".gif", ".bmp", ".webp")) {
                img_files::push(filename);
            } else if (filename != index_file_name) {
                misc_files::push(filename);
            }
        });
    } catch (e) {
        print(dir, e);
    }
    let index_file_path = joinpath(dir, index_file_name);
    let index_time = access(index_file_path, F_OK) ? stat(index_file_path).mtime : 0;
    sub_dirs::sort();
    img_files::sort();
    /* 只处理新增部分。删除的、cover的变化探测不到，不过关系不大 */
    /*
    在 Windows 的 NTFS 文件系统中，文件夹的修改时间（Date modified / LastWriteTime）主要反映该文件夹自身目录项的变化，而不是文件夹内文件内容的变化。可以总结为：直接在该文件夹中增加、删除或重命名项目，通常会改变它的修改时间。
    */
    if (index_time >= max_time) {
        for (let i = 0; i < sub_dirs::length(); i++) {
            let sub_dir = sub_dirs[i];
            let path = joinpath(dir, sub_dir);
            process_dir(path, i < 1 ? null : sub_dirs[i - 1], sub_dirs[i + 1]);
        }
    } else {
        print(index_file_path);
        let sub_dirs_html = "";
        for (let i = 0; i < sub_dirs::length(); i++) {
            let sub_dir = sub_dirs[i];
            let path = joinpath(dir, sub_dir);
            let ctime = stat(path).ctime;
            let cover = process_dir(path, i < 1 ? null : sub_dirs[i - 1], sub_dirs[i + 1]);
            sub_dirs_html += sprintf("<a data-ctime=\"%.0f\" href=\"%s\" target=\"_blank\"><img src = \"%s\">%s</a>\n", ctime,
                urlescape(sub_dir) + "/" + index_file_name, cover == null ? "" : urlescape(sub_dir) + "/" + cover, sub_dir);
        }
        if (sub_dirs_html != "") {
            sub_dirs_html = "<button style=\"position:absolute;right:0;top:-0.7em;\" onclick=\"sort_dirs_by_ctime()\">sort by creation time</button>" + sub_dirs_html;
        }
        // print(sub_dirs_html);
        let img_files_html = "";
        for (let img_name of img_files) {
            img_files_html += sprintf("<figure><img src=\"%1$s\"><figcaption>%1$s</figcaption></figure>\n", urlescape(img_name));
        }
        // print(img_files_html);
        misc_files::sort();
        let misc_files_html = "";
        for (let misc_name of misc_files) {
            misc_files_html += sprintf("<a href=\"%s\">%s</a>\n", urlescape(misc_name), misc_name);
        }
        // print(misc_files_html);
        let prev_link = prev == null ? "<span class = \"button\"></span>" : sprintf("<a class=\"button\" href=\"../%s/%s\">🡠</a>", urlescape(prev), index_file_name);
        let next_link = next == null ? "<span class = \"button\"></span>" : sprintf("<a class=\"button\" href=\"../%s/%s\">🡢</a>", urlescape(next), index_file_name);
        fp = fopen(index_file_path, "w");
        let title = splitpath(dir)[1];
        fprintf(fp, template,
            title, sub_dirs_html, img_files_html, misc_files_html,
            prev_link, up_link, next_link);
        fclose(fp);
    }
    return img_files[0];
};

process_dir(getcwd());
print("Done.");
